"""
构建期脚本：把 shared/data-*.js 的 ESM export 一次性导出为静态 JSON。

为什么需要它：
  后端运行环境（FaaSWorker / 纯 Python 容器 / 无 node 的 serverless）
  不一定带 Node.js。本脚本只在**开发/构建期**执行一次，把 shared 里的
  data-*.js 序列化成 backend/data/json/*.json；运行时 js_loader.py
  纯 Python 读 JSON，不再依赖 node。

什么时候要重新跑：
  shared/data-*.js 任何一个文件改动后，执行：
      python3 backend/export_data.py
  然后把 backend/data/json/ 的变更一起提交。

序列化语义与旧版 subprocess node eval 完全一致：
  - function export            → "[Function]"
  - 以 "function " 开头的字符串 → "[Function]"
  - 可 JSON 序列化的值          → 原样
  - 循环引用等不可序列化值      → "[Unserializable]"
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

# backend/export_data.py → 项目根
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
SHARED_DIR = PROJECT_ROOT / "shared"
JSON_DIR = BACKEND_DIR / "data" / "json"

# 后端实际加载的 13 个数据模块（与 js_loader 便捷方法一一对应）
DATA_MODULES = [
    "data-org.js",
    "data-site.js",
    "data-topics.js",
    "data-process.js",
    "data-performance.js",
    "data-ops.js",
    "data-dashboard.js",
    "data-honor.js",
    "data-customer.js",
    "data-resource.js",
    "data-changelog.js",
    "data-poc.js",
    "data-search.js",
]

# 一次 node 进程 import 全部模块，逐个序列化并写 JSON 文件
_NODE_SCRIPT_TEMPLATE = """
import {{ writeFileSync }} from 'node:fs';

const modules = {{
{import_lines}
}};

const targets = {targets};

function serialize(v) {{
    if (typeof v === 'function') return '[Function]';
    if (typeof v === 'string' && v.startsWith('function ')) return '[Function]';
    try {{
        return JSON.parse(JSON.stringify(v));
    }} catch (e) {{
        return '[Unserializable]';
    }}
}}

const summary = [];
for (const [jsName, mod] of Object.entries(modules)) {{
    const result = {{}};
    for (const [k, v] of Object.entries(mod)) {{
        result[k] = serialize(v);
    }}
    const outPath = targets[jsName];
    writeFileSync(outPath, JSON.stringify(result, null, 2));
    summary.push([jsName, Object.keys(result).length]);
}}
console.log(JSON.stringify(summary));
"""


def export_all() -> None:
    if not shutil.which("node"):
        print(
            "❌ 未找到 node。本脚本是构建期工具，需要在装有 Node.js 的"
            "开发机上执行（运行时后端本身不再需要 node）。",
            file=sys.stderr,
        )
        sys.exit(1)

    # 前置检查：shared 文件齐全
    missing = [m for m in DATA_MODULES if not (SHARED_DIR / m).exists()]
    if missing:
        print(f"❌ shared 目录缺少模块: {missing}", file=sys.stderr)
        sys.exit(1)

    JSON_DIR.mkdir(parents=True, exist_ok=True)

    # 生成 node 脚本里的 import 映射（key 必须与 targets 一致，用 js 文件名）
    import_lines = "\n".join(
        f"  '{m}': await import('{SHARED_DIR / m}'),"
        for m in DATA_MODULES
    )
    # js 文件名 → 输出 json 绝对路径
    targets = {
        m: str(JSON_DIR / m.replace(".js", ".json")) for m in DATA_MODULES
    }

    script = _NODE_SCRIPT_TEMPLATE.format(
        import_lines=import_lines,
        targets=json.dumps(targets, ensure_ascii=False),
    )

    proc = subprocess.run(
        ["node", "--input-type=module", "-e", script],
        capture_output=True,
        text=True,
        timeout=30,
        cwd=str(SHARED_DIR),
    )
    if proc.returncode != 0:
        print(f"❌ node 导出失败:\n{proc.stderr}", file=sys.stderr)
        sys.exit(1)

    summary = json.loads(proc.stdout.strip())

    # 后置校验：每个 JSON 都能被 Python 解析
    print(f"✅ 导出目录: {JSON_DIR}")
    total_keys = 0
    for js_name, key_count in summary:
        json_path = JSON_DIR / js_name.replace(".js", ".json")
        with open(json_path, encoding="utf-8") as f:
            json.load(f)  # 合法性校验
        size = json_path.stat().st_size
        total_keys += key_count
        print(f"   {js_name:<24} → {json_path.name:<24} {key_count:>3} exports, {size:>7,} B")
    print(f"✅ 共 {len(summary)} 个模块、{total_keys} 个顶层 export")


if __name__ == "__main__":
    export_all()
