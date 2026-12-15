from pathlib import Path

from aiohttp import web
from server import PromptServer

from . import api
from .nodes import NODE_CLASS_MAPPINGS, NODE_DISPLAY_NAME_MAPPINGS

ROOT = Path(__file__).parent
DIST = ROOT / "dist"
WORKFLOWS = ROOT / "workflows"
WEB_DIRECTORY = "./web"

routes = PromptServer.instance.routes


@routes.get("/comfyart")
async def comfyart_redirect(request: web.Request) -> web.Response:
    raise web.HTTPFound("/comfyart/")


@routes.get("/comfyart/")
async def comfyart_index(request: web.Request) -> web.StreamResponse:
    index = DIST / "index.html"
    if not index.is_file():
        return web.Response(status=503, text="ComfyArt is not built yet: run `npm install && npm run build` in " + str(ROOT))
    return web.FileResponse(index, headers={"Cache-Control": "no-cache"})


@routes.get("/comfyart/api/view")
async def comfyart_api_view(request: web.Request) -> web.Response:
    """兼容：画布里存的素材地址是 /comfyart/api/view?...，真实接口在 /view。

    这些地址写在项目快照里，浏览器直接拿去当 <img>/<video> 的 src，
    所以这里 302 到 /view，彻底避免画布素材 404、只剩空框。
    """
    qs = request.query_string
    raise web.HTTPFound("/view" + (("?" + qs) if qs else ""))


@routes.get("/comfyart/api/thumb")
async def comfyart_api_thumb(request: web.Request) -> web.Response:
    qs = request.query_string
    raise web.HTTPFound("/comfyart/thumb" + (("?" + qs) if qs else ""))


@routes.get("/comfyart/workflows/{name}")
async def comfyart_workflow(request: web.Request) -> web.StreamResponse:
    name = request.match_info["name"]
    path = (WORKFLOWS / name).resolve()
    if path.parent != WORKFLOWS.resolve() or path.suffix != ".json" or not path.is_file():
        raise web.HTTPNotFound()
    return web.FileResponse(path)


if (DIST / "assets").is_dir():
    routes.static("/comfyart/assets", DIST / "assets")


@routes.get("/comfyart/doctor")
async def comfyart_doctor(request: web.Request) -> web.Response:
    """扫描 workflows/*.api.json，按 /object_info 校验每个模板引用的模型/节点在本机是否可用。

    浏览器打开 http://127.0.0.1:8189/comfyart/doctor 就能看。
    """
    import json
    import re
    import folder_paths

    # ComfyUI 内部维护的文件列表（模型/编码器/vae 等）
    FILE_KINDS = {
        "UNETLoader": ("unet_name", "diffusion_models"),
        "CheckpointLoaderSimple": ("ckpt_name", "checkpoints"),
        "CheckpointLoader": ("ckpt_name", "checkpoints"),
        "CLIPLoader": ("clip_name", "text_encoders"),
        "DualCLIPLoader": ("clip_name1", "text_encoders"),
        "TripleCLIPLoader": ("clip_name1", "text_encoders"),
        "VAELoader": ("vae_name", "vae"),
        "LoraLoader": ("lora_name", "loras"),
        "LoraLoaderModelOnly": ("lora_name", "loras"),
        "ControlNetLoader": ("control_net_name", "controlnet"),
        "UpscaleModelLoader": ("model_name", "upscale_models"),
        "CLIPVisionLoader": ("clip_name", "clip_vision"),
        "StyleModelLoader": ("style_model_name", "style_models"),
        "GligenLoader": ("gligen_name", "gligen"),
    }

    # 拉一次 object_info，拿所有节点类名
    missing_nodes_all = set()
    try:
        import nodes as _nodes  # ComfyUI 内部模块
        known_nodes = set(_nodes.NODE_CLASS_MAPPINGS.keys())
    except Exception:
        known_nodes = set()

    def files_for(kind):
        try:
            return set(folder_paths.get_filename_list(kind))
        except Exception:
            return set()

    def file_exists(kind, name):
        if not name:
            return True
        try:
            p = folder_paths.get_full_path(kind, name)
            if p:
                return True
        except Exception:
            pass
        return name in files_for(kind)

    def available(kind):
        try:
            return sorted(files_for(kind))
        except Exception:
            return []

    def nearest(kind, name):
        """在可用列表里找“最像”的候选：同关键词优先。"""
        cands = available(kind)
        if not cands:
            return []
        toks = [t for t in re.split(r"[_\-.]", (name or "").lower()) if len(t) >= 3]
        scored = []
        for c in cands:
            cl = c.lower()
            score = sum(1 for t in toks if t in cl)
            if score:
                scored.append((score, c))
        scored.sort(reverse=True)
        return [c for _, c in scored[:3]]

    workflows = []
    for p in sorted(WORKFLOWS.glob("*.json")):
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
        except Exception as e:
            workflows.append({"file": p.name, "parse_error": str(e)})
            continue

        # 兼容两种结构：api 格式 {id: node} 或 list
        nodes = []
        if isinstance(data, dict):
            for nid, n in data.items():
                if isinstance(n, dict) and "class_type" in n:
                    nodes.append((str(nid), n))
        elif isinstance(data, list):
            for n in data:
                if isinstance(n, dict) and "class_type" in n:
                    nodes.append((str(n.get("id", "?")), n))

        missing_files, missing_nodes = [], []
        for nid, n in nodes:
            ct = n.get("class_type", "")
            if ct not in known_nodes:
                missing_nodes.append({"node_id": nid, "class": ct})
            spec = FILE_KINDS.get(ct)
            if spec:
                wkey, folder = spec
                v = (n.get("inputs") or {}).get(wkey)
                if isinstance(v, str) and v and not file_exists(folder, v):
                    missing_files.append({
                        "node_id": nid, "class": ct, "want": v,
                        "candidates": nearest(folder, v),
                    })
        workflows.append({
            "file": p.name,
            "nodes": len(nodes),
            "missing_files": missing_files,
            "missing_nodes": missing_nodes,
            "ok": not missing_files and not missing_nodes,
        })

    ok_n = sum(1 for w in workflows if w.get("ok"))
    body = [f"ComfyArt 模板体检 — {len(workflows)} 个模板，{ok_n} 个可直接用", ""]

    for w in workflows:
        if "parse_error" in w:
            body.append(f"✗ {w['file']}  (JSON 解析失败: {w['parse_error']})")
            continue
        mark = "✓" if w["ok"] else "✗"
        body.append(f"{mark} {w['file']}  ({w['nodes']} 节点)")
        for mf in w["missing_files"]:
            body.append(f"    缺文件 [{mf['class']}] 想要: {mf['want']}")
            if mf["candidates"]:
                body.append(f"      本机候选: {' | '.join(mf['candidates'])}")
            else:
                body.append(f"      本机无相近候选")
        for mn in w["missing_nodes"]:
            body.append(f"    缺节点 [{mn['class']}] (node_id={mn['node_id']})")

    text = "\n".join(body)
    return web.Response(
        text="<html><head><meta charset='utf-8'><title>ComfyArt 模板体检</title>"
        "<style>body{font:13px/1.6 ui-monospace,Consolas,monospace;background:#141418;color:#e8e8ec;padding:24px;max-width:1000px;margin:0 auto}"
        "pre{white-space:pre-wrap;word-break:break-all}</style></head>"
        f"<body><h2>ComfyArt 模板体检</h2><pre>{text}</pre></body></html>",
        content_type="text/html",
    )

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]
