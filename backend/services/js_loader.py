"""
加载站点数据为 Python dict —— 纯 Python 读静态 JSON，运行时零 Node 依赖。

数据来源：backend/data/json/*.json，由构建期脚本 export_data.py
从 shared/data-*.js（ESM）一次性导出。shared 里的 data 文件改动后，
重新执行一次 `python3 backend/export_data.py` 即可刷新本目录。

缓存策略：按 JSON 文件 mtime 缓存，文件变更时自动失效。
"""
import json
from pathlib import Path
from typing import Dict, Tuple

# backend/services/js_loader.py → backend/data/json
BACKEND_DIR = Path(__file__).resolve().parent.parent
JSON_DIR = BACKEND_DIR / "data" / "json"

# 文件 → {data, mtime} 缓存
# 兼容 ByteFaaS Native Python3 运行时（Python 3.8，不支持内置泛型下标），统一用 typing 大写形式
_cache: Dict[str, Tuple[dict, float]] = {}


def load_module(filename: str) -> dict:
    """加载 shared/{filename} 对应的静态 JSON 并返回 export dict

    入参保留 .js 文件名以兼容旧调用，例如：
        data_org = load_module("data-org.js")
        data_org["ORG"]["zones"]  # → ['杭一','杭二',...]
    """
    json_name = filename.replace(".js", ".json")
    json_path = (JSON_DIR / json_name).resolve()

    if not json_path.exists():
        raise RuntimeError(
            f"数据文件缺失: {json_path}\n"
            f"请在装有 Node.js 的开发机执行构建期导出脚本：\n"
            f"    python3 backend/export_data.py"
        )

    mtime = json_path.stat().st_mtime

    # 命中缓存且 mtime 未变
    if filename in _cache and _cache[filename][1] == mtime:
        return _cache[filename][0]

    with open(json_path, encoding="utf-8") as f:
        data = json.load(f)

    _cache[filename] = (data, mtime)
    return data


def clear_cache() -> None:
    """清除所有缓存"""
    _cache.clear()


# ======== 便捷封装（签名与旧版完全一致，data.py 零改动）========

def load_org() -> dict:
    """组织架构数据"""
    return load_module("data-org.js")


def load_site() -> dict:
    """站点配置（modules/resources/homeScenes）"""
    return load_module("data-site.js")


def load_topics() -> dict:
    """专题导航"""
    return load_module("data-topics.js")


def load_process() -> dict:
    """过程管理看板"""
    return load_module("data-process.js")


def load_performance() -> dict:
    """绩效管理看板"""
    return load_module("data-performance.js")


def load_ops() -> dict:
    """运营协同看板"""
    return load_module("data-ops.js")


def load_dashboard() -> dict:
    """经营数据看板"""
    return load_module("data-dashboard.js")


def load_honor() -> dict:
    """荣誉激励"""
    return load_module("data-honor.js")


def load_customer() -> dict:
    """客开作业"""
    return load_module("data-customer.js")


def load_resource() -> dict:
    """资源列表"""
    return load_module("data-resource.js")


def load_changelog() -> dict:
    """变更日志"""
    return load_module("data-changelog.js")


def load_poc() -> dict:
    """POC 名单"""
    return load_module("data-poc.js")


def load_search() -> dict:
    """全局搜索索引（searchDocs 函数由前端 data-store 重建）"""
    return load_module("data-search.js")
