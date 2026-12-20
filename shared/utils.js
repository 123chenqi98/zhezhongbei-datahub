/* 共享纯函数 —— 原生版与 Vue 版共同依赖，禁止在视图层复制本文件逻辑 */

/** HTML 转义，用于把用户/数据内容安全插入原生版 innerHTML 模板；Vue 版按官方实践使用 {{ }} 插值，不直接调用 */
export const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** 姓名 → 稳定色相（找人地图渐变头像、东区 POC 名册共用，保证同一人两版同色） */
export const avatarHue = name => { let h = 0; for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 360; };
