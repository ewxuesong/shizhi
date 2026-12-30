import {retrieve} from './retrieval.js'
import {buildMessages,parseSynthesis,responseSchema,previewRequest} from './synthesis.js'
import {choices,createRouter} from './openrouter.js'
import {drawScene} from './scenes.js'
import {drawFlight} from './flight.js'
import {planBrief} from './planner.js'
export function mount(SEED,requestSync,logout,deskUrl,isLocal=false,launchAssistant=false,launchView='today'){
const OWNER=isLocal?'local-studio': 'shizhi-data';
// Local, extractive summaries. Titles and tags can inform ranking, never supply prose.
(() => {
  'use strict';

  // More specific matches come first. The final group adds tags without voting on topic.
  const vocabulary = {
    '智能体': [
      ['智能体', /智能[体體]|(?:^|[^a-z]|ai)agent(?:s|ic)?(?![a-z])|多代理/i],
      ['OpenClaw', /openclaw/i],
      ['MCP', /\bmcp\b|model context protocol/i],
      ['工具调用', /工具调用|(?:tool|function)[ -]?calling/i],
      ['Agent Skills', /agent skills?|claude skills?|智能体技能/i],
      ['LangChain', /langchain/i], ['LangGraph', /langgraph/i],
      ['Dify', /\bdify\b/i], ['Coze', /\bcoze\b|扣子空间/i]
    ],
    'AI 编程': [
      ['Claude Code', /claude[ -]?code\b/i], ['Codex', /\bcodex\b/i],
      ['Cursor', /\bcursor\b/i], ['GitHub Copilot', /github copilot/i],
      ['Vibe Coding', /vibe[ -]?coding/i],
      ['编程', /编程|寫程式|代码|編程|写程序|(?:^|[^a-z])coding\b|code review|coding assistant|software engineering/i]
    ],
    '图像与视频': [
      ['Midjourney', /midjourney/i], ['ComfyUI', /comfy[ -]?ui/i],
      ['Stable Diffusion', /stable diffusion|sdxl/i], ['FLUX', /\bflux\b/i],
      ['可灵', /可灵|\bkling(?![a-z])/i], ['即梦', /即梦|dreamina/i],
      ['海螺 AI', /海螺\s*(?:ai|视频|生成)|hailuo\b/i], ['通义万相', /通义万相|\bwan[x.]?\s*2[.\d]/i],
      ['文心一格', /文心一格/], ['混元视频', /混元视频|hunyuanvideo/i],
      ['剪映', /剪映|capcut/i], ['美图设计室', /美图设计室/], ['稿定设计', /稿定设计/],
      ['LiblibAI', /liblib|哩布哩布/i], ['星流', /星流/],
      ['Vidu', /\bvidu(?![a-z])/i], ['PixVerse', /pixverse/i], ['Seedream', /seedream/i],
      ['Runway', /\brunway\b/i], ['Sora', /\bsora(?![a-z])/i], ['Veo', /\bveo(?![a-z])/i],
      ['Nano Banana', /nano[ -]?banana/i], ['Seedance', /seedance/i], ['Firefly', /adobe firefly/i],
      ['Recraft', /\brecraft\b/i], ['Figma', /\bfigma\b/i], ['Stitch', /\bstitch\b/i],
      ['MasterGo', /mastergo/i], ['即时设计', /即时设计/], ['Canva', /canva|可画/i],
      ['Photoshop', /photoshop/i], ['After Effects', /after effects/i], ['Blender', /blender/i],
      ['界面设计', /界面设计|交互设计|设计系统|网页设计|设计稿|组件库|原型设计|\b(?:ui|ux)\b|interface design|web design|design system/i],
      ['视觉设计', /视觉设计|平面设计|(?:ai|aigc)\s*设计|(?:视频|视觉|图像|设计)(?:工作流|创作)|海报|插画|绘画|字体设计|角色设计|包装设计|品牌设计|排版|配色|分镜|运镜|动效|动画|\blogo\b|illustration|motion design/i],
      ['后期制作', /剪辑|后期(?:制作|教程|处理)|(?:ai\s*|视频|影视|摄影|拍摄|影片)后期|图像编辑|修图|抠图|调色|特效|合成视频|(?:image|video) editing|post.production/i],
      ['生图', /文生图|图生图|生图|ai\s*(?:绘画|图像|图片|摄影|image)|图像生成|生成图像|生成图片|图片生成|text.to.image|image generation/i],
      ['视频生成', /图生视频|文生视频|生成视频|视频生成|ai\s*(?:视频|video)|video generation|text.to.video|image.to.video/i],
      ['视觉生成', /视觉生成|生成式视觉|生成式设计|视觉创作|生成式图像|生成式视频|generative (?:art|design)|ai[ -]?art\b/i],
      ['AIGC', /\baigc\b/i]
    ],
    '效率工具': [
      ['NotebookLM', /notebook[ -]?lm/i], ['n8n', /\bn8n\b/i], ['Notion AI', /notion ai/i],
      ['自动化', /自动化|自動化|automation/i], ['工作流', /工作流|workflows?/i],
      ['提示词', /提示[词詞]|提示工程|\bprompts?(?:ing)?\b/i],
      ['知识管理', /知识管理|知识库|第二大脑|knowledge base|笔记整理/i],
      ['办公提效', /办公|提效|提[高升]效率|生产力|效率工具|ai\s*工具|会议纪要|整理文档|数据分析|写作|productivity|spreadsheet|presentation/i]
    ],
    '模型与研究': [
      ['大模型', /大模型|语言模型|語言模型|\bllms?\b|language models?|基础模型|foundation models?/i],
      ['多模态', /多模态|multimodal/i], ['RAG', /\brag\b|检索增强|retrieval.augmented/i],
      ['模型训练', /预训练|微调|fine[ -]?tuning|模型训练|蒸馏|\blora\b/i],
      ['模型评测', /benchmark|评测|模型对比|模型测评|评估模型/i],
      ['机器学习', /强化学习|深度学习|机器学习|神经网络|transformers?|machine learning|deep learning|reinforcement learning/i],
      ['研究', /论文|研究进展|开源模型|推理模型|arxiv|research paper|reasoning models?/i]
    ],
    '行业动态': [
      ['投融资', /融资|投资|估值|收购|并购|财报|funding|valuation|acquisition|investment/i],
      ['产业趋势', /行业|产业|趋势|市场份额|创业|商业化|监管|政策|industry|regulation|startup/i],
      ['发布动态', /发布|重磅上线|新动态|每日速递|快讯|announc(?:es?|ed|ing)|launch(?:es|ed)?\b/i]
    ],
    '其他': [
      ['ChatGPT', /chatgpt/i], ['OpenAI', /openai/i], ['GPT', /\bgpt(?:\b|\d)/i],
      ['DeepSeek', /deepseek/i], ['Claude', /claude(?![ -]?(?:code|skills?))/i],
      ['Anthropic', /anthropic/i], ['Gemini', /gemini/i], ['Qwen', /通义千问|千问|\bqwen/i],
      ['Llama', /\bllama/i], ['豆包', /豆包/], ['Kimi', /\bkimi\b/i]
    ]
  };
  const generic = new Set(['编程', '视觉设计', '界面设计', '后期制作', '办公提效', '自动化', '工作流', '知识管理', 'n8n',
    '模型评测', '研究', '投融资', '产业趋势', '发布动态', 'Runway', 'FLUX', 'Figma', 'Stitch', 'MasterGo', '即时设计',
    'Canva', 'Photoshop', 'After Effects', 'Blender', '剪映', '美图设计室', '稿定设计']);
  const aiTerms = /(?:^|[^a-z])(?:ai|aigc|genai|agi)(?![a-z])|人工智[能慧]|artificial intelligence|生成式|机器学习|深度学习|figma make|google stitch/i;
  const normalize = value => String(value ?? '').replace(/[\s\p{P}\p{S}]+/gu, '').toLowerCase();

  function classify(item, body) {
    const supplied = Array.isArray(item.tags) ? item.tags.map(t => String(t).trim().replace(/^#/, '')).filter(Boolean) : [];
    const title = [item.title, ...supplied].join(' ').normalize('NFKC');
    const text = (body + ' ' + (item.summary || '')).normalize('NFKC');
    const hits = [];
    let topic = '其他', best = 0, ai = aiTerms.test(title) || aiTerms.test(text);
    for (const [category, rules] of Object.entries(vocabulary)) {
      let score = 0;
      for (const [label, expression] of rules) {
        const inTitle = expression.test(title);
        if (!inTitle && !expression.test(text)) continue;
        const specific = !generic.has(label);
        if (specific) ai = true;
        const weight = (inTitle ? 7 : 2) * (specific ? 1.35 : 1);
        score += weight;
        hits.push({ label, weight });
      }
      if (category !== '其他' && score > best) {
        topic = category;
        best = score;
      }
    }
    if (topic === '其他' && /设计|视觉|图像|design(?:er|ing)?\b/i.test(title)) topic = '图像与视频';
    if (topic === '其他' && ai && /模型|models?\b/i.test(title + ' ' + text)) topic = '模型与研究';
    const found = hits.sort((a, b) => b.weight - a.weight).map(h => h.label);
    const tags = [];
    for (const label of [...supplied, ...found]) {
      if (tags.length >= 3) break;
      if (!tags.some(t => normalize(t) === normalize(label))) tags.push(label);
    }
    if (!tags.length && ai) tags.push('AI');
    return { topic, tags, ai };
  }

  // Keep the text supplied by the user. Remove URL-only entries and share prompts.
  function content(value, title) {
    const text = String(value ?? '').slice(0, 48000)
      .replace(/!?\[[^\[\]\n]*\]\(https?:\/\/[^\s)]*\)/gi, ' ')
      .replace(/(?:https?:\/\/|www\.|\b(?:xiaohongshu\.com|xhslink\.com|bilibili\.com|b23\.tv|mp\.weixin\.qq\.com|twitter\.com|x\.com|t\.co)\/)[^\s，。！？；、）】」》]+/gi, ' ')
      .replace(/(?:复制(?:本条|这条|这段|此)?(?:内容|口令|链接|分享)?[，, ]*)?打开【?(?:小红书|哔哩哔哩|微信)】?[，, ]*(?:查看|观看|搜索)[^\n。]{0,45}(?:。|$)/g, '')
      .replace(/^[ \t]*(?:分享链接|原文链接|链接|来源|原文|网址|查看原文|点击查看|网页链接)[ \t]*[:：]?[ \t]*$/gm, '')
      .replace(/^[ \t]*(?:#[^\s#]+[ \t]*)+$/gm, '')
      .trim();
    if (text.length < 3 || !/[\p{L}\p{N}]/u.test(text) || normalize(text) === normalize(title)) return '';
    return text;
  }

  const wordSegmenter = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('zh', { granularity: 'word' });
  const sentenceSegmenter = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('zh', { granularity: 'sentence' });
  function keywords(text) {
    const lower = text.toLowerCase();
    if (!wordSegmenter) return new Set(lower.match(/[a-z0-9]+|[\u3400-\u9fff]{2}/g) || []);
    const words = new Set();
    for (const {segment, isWordLike} of wordSegmenter.segment(lower)) {
      if (isWordLike && segment.length > 1 && !/^(?:我们|可以|一个|这个|使用|进行|通过|已经|the|and|to|of|is|on|for|in|with|as|it)$/.test(segment)) {
        words.add(segment);
      }
    }
    return words;
  }

  function sentences(body, title) {
    const seen = new Set([normalize(title)]);
    const list = [];
    for (let line of body.split(/[\r\n]+/)) {
      line = line.trim().replace(/^(?:#{1,6}|[-*>])\s+/, '').replace(/\s+/g, ' ');
      if (!line) continue;
      const parts = sentenceSegmenter ? sentenceSegmenter.segment(line)
        : line.replace(/([。！？!?]|\.\s+)/g, '$1\n').split('\n').map(segment => ({segment}));
      for (const {segment} of parts) {
        const text = segment.trim(), key = normalize(text);
        if (key.length < 3 || seen.has(key) || /^(?:点赞关注|一键三连|记得点赞|关注我|欢迎点赞|点击下方|长按识别|微信扫一扫|免责声明|大家好我是)/.test(key)) continue;
        seen.add(key);
        list.push({ text, index: list.length, words: keywords(text.slice(0, 500)) });
        if (list.length >= 360) return list;
      }
    }
    return list;
  }

  const clip = (text, max) => text.length <= max ? text : Array.from(text).slice(0, max - 1).join('').trimEnd() + '…';
  function extract(body, title) {
    const list = sentences(body, title);
    if (!list.length) return { summary: '', points: [] };
    const titleWords = keywords(String(title || ''));
    const frequency = new Map();
    for (const s of list) for (const w of s.words) frequency.set(w, (frequency.get(w) || 0) + 1);
    // Reward vocabulary shared with the title and other sentences, plus concrete findings.
    for (const s of list) {
      let relevance = 0;
      for (const w of s.words) relevance += (titleWords.has(w) ? 2 : 0) + Math.min(2, Math.log2(frequency.get(w)));
      s.score = relevance / Math.sqrt(1 + s.words.size) + 2 / (1 + s.index);
      if (s.text.length >= 12 && s.text.length <= 155) s.score += 1;
      if (/因此|结果|建议|结论|实测|注意|关键|相比|提升|降低|减少|限制|result|improv|\d+(?:%|倍|秒|分钟|小时)/i.test(s.text)) s.score += 1.2;
      if (/[?？]$/.test(s.text) || s.text.length < 9) s.score -= 2;
      if (/^(大家好|我是|给大家|欢迎)/.test(s.text)) s.score -= 2;
    }
    list.sort((a, b) => b.score - a.score || a.index - b.index);
    // Avoid repetition, then restore source order inside the summary and the bullet list.
    const chosen = [];
    for (const s of list) {
      const similar = chosen.some(other => {
        if (Math.min(s.words.size, other.words.size) < 4) return false;
        let same = 0;
        for (const word of s.words) if (other.words.has(word)) same++;
        return same / (s.words.size + other.words.size - same) >= .75;
      });
      if (!similar && (!chosen.length || s.score > 0)) chosen.push(s);
      if (chosen.length === 5) break;
    }
    const main = chosen.splice(0, 1);
    if (chosen.length && main[0].text.length < 65 && main[0].text.length + chosen[0].text.length < 140) {
      main.push(chosen.shift());
    }
    const inOrder = (a, b) => a.index - b.index;
    const summary = clip(main.sort(inOrder).map(s => s.text).join(' ').replace(/([。！？]) /g, '$1'), 150);
    const points = chosen.slice(0, 3).sort(inOrder).map(s => clip(s.text, 120));
    return { summary, points };
  }
  function analyze(item = {}) {
    const body = content(item.body, item.title);
    return { ...classify(item, body), ...extract(body, item.title) };
  }

  // Convert each local calendar date to a day number to avoid DST and UTC cutover errors.
  const dayMs = 86400000;
  function localDay(value) {
    if (value == null || value === '') return NaN;
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return Date.parse(value) / dayMs;
    const d = new Date(value);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / dayMs;
  }
  // A deterministic daily shuffle breaks close ties in the reading backlog.
  function rotation(id, day) {
    let hash = 0;
    for (const char of String(id)) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
    hash = Math.imul(hash ^ day, 0x9e3779b1);
    return (hash >>> 0) / 4294967296;
  }
  function daily(items = [], { date, limit = 5, interests = [] } = {}) {
    const today = localDay(new Date());
    const target = localDay(date);
    const day = Number.isFinite(target) ? target : today;
    const focus = new Set(interests);
    const pool = [];
    for (const item of items) {
      if (!item || item.id == null || item.deleted || item.deletedAt || item.trashed || item.trashedAt) continue;
      const saved = localDay(item.savedAt);
      if (saved > day || (!Number.isFinite(saved) && day < today)) continue;
      const text = content(item.summary, item.title) || content(item.body, item.title);
      if (!text) continue;
      const age = Number.isFinite(saved) ? day - saved : Infinity;
      const match = focus.has(item.topic);
      const score = (item.read ? 0 : 26) + (item.starred ? 17 : 0) + (match ? 29 : 0)
        + 19 / (1 + age / 4) + (item.ai ? 4 : 0) + Math.min(5, text.length / 18) + 6 * rotation(item.id, day);
      const reasons = [
        item.starred && '星标收藏', match && '关注主题',
        age === 0 ? (day === today ? '今日收藏' : '当日收藏') : age < 7 && '近期收藏',
        !item.read && '未读'
      ].filter(Boolean);
      pool.push({ item, score, reason: reasons.slice(0, 2).join(' · ') || '收藏回顾' });
    }
    const out = [], picked = new Set(), topics = new Map(), sources = new Map();
    while (out.length < Math.floor(limit) && out.length < pool.length) {
      let winner, best = -Infinity;
      for (const row of pool) {
        const { id, topic, source } = row.item;
        if (picked.has(id)) continue;
        const score = row.score - 10 * (topics.get(topic) || 0) - 4 * (sources.get(source) || 0);
        if (score > best) { winner = row; best = score; }
      }
      if (!winner) break;
      const { id, topic, source } = winner.item;
      picked.add(id);
      topics.set(topic, (topics.get(topic) || 0) + 1);
      sources.set(source, (sources.get(source) || 0) + 1);
      out.push({ id, reason: winner.reason });
    }
    return out;
  }

  globalThis.Digest = Object.freeze({ analyze, daily });
})();

;
/* Offline collection import. Treat inputs as text, including bookmark HTML. */
(() => {
  'use strict';

  const string = value => typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  const bareDomain = /^(?:www\.|(?:[\w-]+\.)*(?:xiaohongshu\.com|xhslink\.com|bilibili\.com|b23\.tv|weixin\.qq\.com|twitter\.com|x\.com)\/)/i;
  function webURL(raw) {
    let value = string(raw).replace(/&amp;/gi, '&');
    if (bareDomain.test(value)) value = 'https://' + value;
    if (!/^https?:\/\//i.test(value) || /[\s\\]/.test(value)) return '';
    try {
      const u = new URL(value);
      return u.hostname && !u.username && !u.password ? u.href : '';
    } catch { return ''; }
  }

  function sourceFor(raw) {
    const url = webURL(raw);
    if (!url) return 'other';
    const host = new URL(url).hostname.replace(/\.$/, '');
    if (/(^|\.)(xiaohongshu\.com|xhslink\.com)$/.test(host)) return 'xhs';
    if (/(^|\.)(bilibili\.com|b23\.tv|bilibili\.tv)$/.test(host)) return 'bili';
    if (/(^|\.)weixin\.qq\.com$/.test(host)) return 'wx';
    if (/(^|\.)(x\.com|twitter\.com|t\.co)$/.test(host)) return 'x';
    return 'other';
  }

  // Keep the original, potentially signed URL on the item. Strip tracking only for comparison.
  function key(item) {
    const url = webURL(item.url);
    if (!url) {
      const parts = [item.title, item.body || item.summary].map(v => string(v).normalize('NFKC').replace(/\s+/g, ' '));
      return parts.some(Boolean) ? 'text:' + JSON.stringify(parts) : '';
    }
    const u = new URL(url), p = u.searchParams, path = u.pathname.replace(/\/+$/, '');
    const source = sourceFor(url);
    if (source === 'xhs') {
      const id = path.match(/^\/(?:explore|discovery\/item|user\/profile\/[^/]+)\/([\w-]+)/i)?.[1];
      if (id) return 'xhs:' + id;
    } else if (source === 'bili') {
      const id = path.match(/^(?:\/video)?\/(BV\w+|av\d+)/i)?.[1] || p.get('bvid');
      if (id) return 'bili:' + id + (Number(p.get('p')) > 1 ? ':p' + Number(p.get('p')) : '');
    } else if (source === 'x') {
      const id = path.match(/\/status(?:es)?\/(\d+)/i)?.[1];
      if (id) return 'x:' + id;
    } else if (source === 'wx') {
      if (path.startsWith('/s/')) return 'wx:' + path.slice(3);
      if (p.get('__biz') && p.get('mid')) return 'wx:' + [p.get('__biz'), p.get('mid'), p.get('idx') || 1].join(':');
    }
    for (const k of [...p.keys()]) {
      if (/^(?:utm_.*|spm(?:_id_from)?|fbclid|gclid|share_(?:id|source|token|from)|xsec_(?:source|token)|vd_source|tracking_id)$/i.test(k) ||
          (source !== 'other' && /^(?:from|share|scene|src|s|t|isappinstalled|timestamp|app_platform|app_version|xhsshare|xhslink|shareid|share_from|share_medium)$/i.test(k))) p.delete(k);
    }
    p.sort();
    const fragment = /^#(?:!|\/)/.test(u.hash) ? u.hash : '';
    return 'url:' + u.host.replace(/^www\./, '') + path + u.search + fragment;
  }

  function isoDate(raw) {
    let value = string(raw);
    if (!value) return '';
    if (/^\d{10,13}$/.test(value)) value = Number(value) * (value.length === 10 ? 1000 : 1);
    else {
      value = value.replace(/[年/]/g, '-').replace(/月/g, '-').replace(/日/g, '').trim();
      if (!/\d{4}/.test(value)) return '';
    }
    const d = new Date(value);
    return Number.isFinite(d.valueOf()) ? d.toISOString() : '';
  }

  const fields = {
    title: 'title name 标题 名称 文章标题 笔记标题 视频标题 收藏标题 题目',
    url: 'url link href uri shareurl originalurl canonicalurl expandedurl permalink 链接 网址 地址 原文链接 原文地址 原始链接 分享链接 视频链接 笔记链接 收藏链接',
    body: 'body content text fulltext description desc note notes excerpt transcript article 正文 原文 内容 文章内容 文本 字幕 介绍 简介 描述 备注 笔记 摘录',
    author: 'author creator byline owner uploader user publisher username nickname screenname 作者 发布者 创作者 博主 账号 视频作者 up主 公众号',
    source: 'source platform site 来源 平台 内容来源 来源平台 网站',
    savedAt: 'savedat saveddate date adddate dateadded favtime createdat createtime collectedat bookmarkedat timestamp 收藏日期 收藏时间 保存日期 保存时间 时间 日期 添加时间 创建时间',
    tags: 'tags tag topics keywords labels 标签 主题 关键词 关键字',
    summary: 'summary abstract digest aisummary 摘要 总结 概要 AI摘要'
  };
  const names = new Map();
  for (const [field, list] of Object.entries(fields)) {
    for (const alias of list.toLowerCase().split(' ')) names.set(alias, field);
  }
  const fieldFor = label => names.get(label.trim().toLowerCase().replace(/[\s_-]/g, ''));
  function standardize(obj) {
    if (!obj || typeof obj !== 'object') return null;
    const v = Object.create(null);
    for (const [label, value] of Object.entries(obj)) {
      const field = fieldFor(label);
      if (field && value && (!v[field] || label === field)) v[field] = value;
    }
    const url = webURL(v.url), body = string(v.body), summary = string(v.summary);
    let title = string(v.title);
    if (!title && body) title = headline(body);
    if (!url && !title && !summary) return null;
    const src = string(v.source).toLowerCase().replace(/\s/g, '');
    let source = sourceFor(url);
    if (source === 'other') {
      if (/^(xhs|小红书|xiaohongshu|rednote)$/.test(src)) source = 'xhs';
      else if (/^(bili|b站|bilibili|哔哩哔哩)$/.test(src)) source = 'bili';
      else if (/^(wx|公众号|wechat|微信|微信公众号|weixin)$/.test(src)) source = 'wx';
      else if (/^(x|推特|twitter)$/.test(src)) source = 'x';
    }
    const author = string(v.author) || string(v.author?.name) || string(v.author?.nickname) || string(v.author?.screen_name);
    const rawTags = Array.isArray(v.tags) ? v.tags : string(v.tags).split(/[\s,，、;；|#]+/);
    const tags = [...new Set(rawTags.map(t => string(t).replace(/^#/, '')).filter(Boolean))];
    return {title, url, body, author, source, savedAt: isoDate(v.savedAt), tags, summary};
  }

  function jsonRows(data, depth = 0) {
    if (!data || depth > 16) return [];
    if (typeof data === 'string') return plain(data);
    if (Array.isArray(data)) return data.flatMap(value => jsonRows(value, depth + 1));
    if (typeof data !== 'object') return [];
    for (const field of ['items', 'bookmarks', 'data', 'list', 'medias', 'children', 'records', '收藏']) {
      if (data[field] && typeof data[field] === 'object') return jsonRows(data[field], depth + 1);
    }
    const obj = data.bookmark || data.tweet || data;
    const id = string(obj.tweetId || obj.tweet_id || obj.id_str);
    if (/^\d+$/.test(id)) return [{ ...obj, url: 'https://x.com/i/status/' + id }];
    if (/^BV\w+$/.test(string(obj.bvid))) return [{ ...obj, url: 'https://www.bilibili.com/video/' + obj.bvid, author: obj.upper?.name || obj.author || obj.owner, body: obj.body || obj.intro || obj.desc }];
    return [obj];
  }

  // Netscape bookmark files. Do not insert imported HTML into a document.
  function decodeEntities(text) {
    const codes = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '};
    return text.replace(/&(amp|lt|gt|quot|apos|nbsp|#\d+|#x[\da-f]+);/gi, (raw, name) => {
      if (name[0] !== '#') return codes[name.toLowerCase()];
      const cp = Number(name.slice(1).replace(/^x/i, '0x'));
      return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : raw;
    });
  }
  function bookmarks(text) {
    const rows = [];
    for (const match of text.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)) {
      const attrs = Object.create(null);
      for (const [,k,q1,q2,bare] of match[1].matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
        attrs[k.toLowerCase()] = decodeEntities(q1 ?? q2 ?? bare);
      }
      const url = webURL(attrs.href);
      if (url) rows.push({url, title: decodeEntities(match[2].replace(/<[^>]+>/g, '')), savedAt: attrs.add_date, tags: attrs.tags});
    }
    return rows;
  }

  // Support escaped quotes, newlines inside quoted fields, and TSV pasted from spreadsheets.
  function cells(text, delim) {
    const records = [];
    let row = [], value = '', quoted = false;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i];
      if (c === '"' && (quoted || !value)) {
        if (quoted && text[i + 1] === '"') { value += '"'; i++; }
        else quoted = !quoted;
      } else if (c === undefined || (!quoted && (c === delim || c === '\n'))) {
        row.push(value.trim());
        value = '';
        if (c !== delim) {
          if (row.some(Boolean)) records.push(row);
          row = [];
        }
      } else value += c;
    }
    return records;
  }
  function table(text, ext) {
    const first = text.split('\n', 1)[0];
    const delim = first.includes('\t') ? '\t' : first.includes(';') && !first.includes(',') ? ';' : ',';
    const force = ext === 'csv' || ext === 'tsv';
    if (!force && (!first.includes(delim) || !text.includes('\n'))) return null;
    if (!force && !first.split(delim).some(cell => fieldFor(cell.replace(/"/g, '')))) return null;
    const rows = cells(text, delim);
    if (!rows.length) return [];
    let header = rows[0].map(fieldFor);
    if (header.some(Boolean)) rows.shift();
    else {
      if (!force) return null;
      if (rows[0].length === 1) return rows.flatMap(row => plain(row[0]));
      header = webURL(rows[0][0]) ? ['url', 'title', 'body'] : ['title', 'url', 'body'];
    }
    return rows.map(row => Object.fromEntries(header.flatMap((field, i) => field ? [[field, row[i]]] : [])));
  }

  const headline = text => {
    const first = text.split(/[\n。！？!?]/, 1)[0].trim() || text;
    const chars = Array.from(first);
    return chars.length > 36 ? chars.slice(0, 36).join('') + '…' : first;
  };
  // A scheme is optional for common clipboard links from the supported services.
  const linkPattern = /(?:https?:\/\/|(?<![\w.@/-])(?:www\.|(?:[\w-]+\.)*(?:xiaohongshu\.com|xhslink\.com|bilibili\.com|b23\.tv|weixin\.qq\.com|twitter\.com|x\.com)\/))[^\s<>"'，。；！、【】（）《》“”]+/gi;
  function links(text) {
    const results = [];
    for (const m of text.matchAll(linkPattern)) {
      let raw = m[0].replace(/[\]}>.,;!?:]+$/g, '');
      if (raw.endsWith(')')) {
        const excess = raw.split(')').length - raw.split('(').length;
        if (excess > 0) raw = raw.slice(0, -excess);
      }
      const url = webURL(raw);
      if (url) results.push({url, raw, index: m.index});
    }
    return results;
  }
  const unbullet = text => text.replace(/^\s*(?:#{1,6}\s+|[-*+]\s+(?:\[[ xX]\]\s+)?|\d+[.)、]\s*)/, '').trim();
  function single(text, link) {
    const row = {url: link?.url || ''};
    const platform = sourceFor(row.url);
    if (link) {
      text = text.replace('(' + link.raw + ')', '').replace('<' + link.raw + '>', '').replace(link.raw, '');
      text = text.replace(/^\s*\[([^\]\n]+)\]\s*$/gm, '$1');
    }
    if (platform === 'xhs') {
      text = text.replace(/复制(?:(?:本条|这条|此|该|这段)?(?:信息|链接|内容|口令|文案))?后?[，,\s]*打开[^\n]*小红书[^\n]*/gi, '')
        .replace(/打开【?小红书】?(?:App)?查看(?:精彩|完整)?(?:内容|笔记)[！!。]?/gi, '')
        .replace(/(\p{Extended_Pictographic}\uFE0F?)\s*[\w-]{6,}\s*\1/gu, '')
        .replace(/^\s*\d+\s*(?=【)/, '')
        .replace(/【([^】\n]+?)\s*\|\s*小红书[^】\n]*】/, (_, label) => {
          const cut = label.lastIndexOf(' - ');
          if (cut < 0) return label;
          row.author = label.slice(cut + 3).trim();
          return label.slice(0, cut);
        })
        .replace(/^\s*(.*?)\s*发布了(?:一篇|一个)?小红书笔记[，,！!\s]*(?:快来看吧[！!。]?)?/m, (_, a) => {
          if (a) row.author = a.trim();
          return '';
        }).replace(/^[，,。\s]+|[，,。\s]+$/g, '');
    }
    if (platform === 'bili') {
      text = text.replace(/【([^】\n]+?)\s*[-—|｜]\s*(?:哔哩哔哩|bilibili)】/i, '$1')
        .replace(/复制[^\n]*打开[^\n]*哔哩哔哩[^\n]*/g, '');
    }
    const lines = [];
    let startsWithBody = false;
    for (const raw of text.split('\n')) {
      let line = unbullet(raw);
      if (link && !lines.length && !row.title) {
        const md = line.match(/^\[([^\]]+)\]\s*(?:[-—：:｜|]\s*)?(.*)$/);
        if (md) {
          row.title = md[1];
          line = md[2];
        }
      }
      const meta = line.match(/^([^:：]{1,20})[:：]\s*(.*)$/);
      const field = meta && fieldFor(meta[1]);
      if (field === 'url') continue;
      if (field && field !== 'body') row[field] = meta[2];
      else if (line) {
        if (field === 'body' && !lines.length) startsWithBody = true;
        lines.push(field === 'body' ? meta[2] : line);
      }
    }
    if (!lines.length) return row;
    if (row.title || startsWithBody) row.body = lines.join('\n');
    else if ((lines.length > 1 && lines[0].length < 90) || (lines.length === 1 && lines[0].length <= (link ? 90 : 36))) {
      row.title = lines[0].replace(/^\[([^\]]+)\]$/, '$1');
      row.body = lines.slice(1).join('\n');
    } else row.body = lines.join('\n');
    return row;
  }

  function block(text) {
    const all = links(text);
    if (all.length < 2) return [single(text, all[0])];
    // Group title + link + notes, keeping subsequent standalone URLs separate.
    const rows = [];
    let acc = '', active, prefix = '';
    // Do not treat a list heading as the title of its first bookmark.
    text = text.replace(/^#{1,6}\s+[^\n]+\n+(?=[-*+]\s+\[)/, '');
    for (const line of text.split('\n')) {
      const found = links(line);
      if (!found.length) { prefix += line + '\n'; continue; }
      if (active) {
        const breakAt = prefix.lastIndexOf('\n\n');
        if (breakAt >= 0) {
          acc += '\n' + prefix.slice(0, breakAt);
          prefix = prefix.slice(breakAt + 2);
        } else if (line.slice(0, found[0].index).trim() || !acc.includes('\n')) {
          acc += '\n' + prefix;
          prefix = '';
        }
        rows.push(single(acc, active));
      }
      let start = 0;
      for (let i = 0; i < found.length; i++) {
        active = found[i];
        let end = i + 1 < found.length ? active.index + active.raw.length : line.length;
        if (line[end] === ')' || line[end] === '>') end++;
        acc = prefix + line.slice(start, end).replace(/^[\s;,，；、]+/, '');
        start = end;
        prefix = '';
        if (i + 1 < found.length) rows.push(single(acc, active));
      }
    }
    if (active) rows.push(single(acc + '\n' + prefix, active));
    return rows;
  }
  function plain(text) {
    return text.replace(/[,;](?=https?:\/\/)/gi, '\n').split(/\n[ \t]*---+[ \t]*\n|\n(?=#{1,6}\s+)/).map(t => t.trim()).filter(Boolean).flatMap(block);
  }
  function parse(raw, filename = '') {
    const text = string(raw).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\0/g, '');
    if (!text) return [];
    const ext = string(filename).split('.').pop().toLowerCase();
    let records;
    const json = text.replace(/^window\.YTD\.(?:bookmark|bookmarks|tweets?)\.part\d+\s*=\s*/, '');
    if (ext === 'json' || /^[\[{]/.test(json)) {
      try { records = jsonRows(JSON.parse(json.replace(/;$/, ''))); }
      catch { if (ext === 'json') return []; }
    }
    if (!records && (['html', 'htm'].includes(ext) || /<!DOCTYPE NETSCAPE-Bookmark-file|<a\b[^>]*href\s*=/i.test(text))) records = bookmarks(text);
    if (!records) records = table(text, ext) ?? plain(text);
    return records.map(standardize).filter(Boolean);
  }
  globalThis.InboxIO = Object.freeze({parse, sourceFor, key});
})();

;
// Local heuristics, not a verification of live offers or software versions.
(() => {
 'use strict'
 const cutoffs = Object.freeze({fast:30, access:90, version:180})
 const DAY = 86400000
 function day(v){
  if(!v) return NaN
  if(typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v))return Date.parse(v)/DAY
  const d=new Date(v)
  return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY
 }
 const intent=/教程|实战|安装|配置|部署|工作流|工作流程|案例|技巧|制作|教学|如何|实操|入门|设计|实测|构图|调色|色彩|动画|运镜|分镜|线稿|布光|字体|打光|材质|创作|绘画|插画|造字|动效|原理|复刻|剪辑|图标|方法论|复盘|复现|演示|课程|how to|tutorial|case study/i
 const hot=/限时(?:免费|优惠|开放|折扣|领取|福利|特价|体验|活动|免单)|(?<!无)限免|限时\d+\s*(小时|天)|限量(?:内测|名额|免费|发放)|今日特价|限今日|优惠码|折扣码|优惠券|限时价|早鸟价|秒杀价|活动截止|报名截止|内测(?:招募|资格|申请|名额)|开放(?:内测|公测|申请)|抢先体验|邀请码|邀请名额|\blimited[- ]time\b|\bpromo code\b|\bearly bird\b/i
 const bulletin=/日榜|周榜|月榜|热榜|本周(?:精选|榜单|热门|速览|快报)|(?:周|月|日)报(?:\s*第?\d+|[｜|丨:：])|(?:早报|晚报|周报|日报|快讯|周刊|资讯速递)$|(?:这周|本周|今日|本月).{0,12}(?:热度|涨星|排行|新闻|榜单)|github.{0,12}(?:月|周|趋势|热门|top\s*\d+)|weekly (roundup|news)|daily (digest|news)/i
 const access=/免费(?:申请|注册|入口|额度|渠道|次数|领取|访问|体验|试用|无限使用|使用|用(?:上|各|大|好|遍|到|[a-z]))|(?:无限|无偿|在线)免费用|(?:gpt[ .-]?\d*|claude|gemini|会员|账号|接口|api)(?:\s*\d*[ .\d]*)?免费(?:[】！!？?]|$)|白嫖|无限次使用|(?:注册|登录)(?:验证|入口|流程|方法|教程|攻略|失败)|(?:申请|开通|购买|注册|续费|充值|订阅).{0,16}(?:账号|chatgpt|plus|claude|copilot|会员|pro\b|教程|渠道|套餐)|(?:账户|账号|会员|额度)(?:解封|充值|价格|到期|注册|申请|购买|续费)|解封申诉|镜像(?:站|网站|版本|地址)|(?:api|会员|套餐|模型|订阅).{0,5}(?:涨价|降价|价格调整|调价|价格表|价格对比)|(?:免费|付费|收费)使用渠道|free trial|free credits|pricing update/i
 const release=/发布会|重磅(?:发布|官宣|消息|更新)|今日更新|昨晚刚发布|正式(?:上线|发布|公测)|(?:模型|插件|模式|功能|工具|版本|\d(?:\.\d+)?)(?:已|刚|全新)?(?:正式)?(?:发布|上线|官宣)|(?:发布|官宣)(?:了|全新|最新|最强|新|[a-z])|(?:重大|官网大|王炸|炸裂|史诗级|全新)更新|(?:更新了什么|有哪些更新)|(?:模型|模式|版本).{0,3}新功能|\bjust launched\b|\brelease notes\b/i
 const software=/(?:插件|模型|软件|本地|启动器|整合包|webui|comfy\s?ui|stable ?diffusion|controlnet|python|cuda|环境|云端|依赖|扩展).{0,26}(?:安装|部署|(?<!电脑)配置|搭建|升级)|安装(?:教程|指南|包|方法|攻略|步骤|流程|使用|详解|教学|报错|.{0,12}插件)|一键(?:安装|部署)|部署(?:教程|攻略|指南|步骤|流程|方案|安装|启动器)|环境搭建|兼容性|版本(?:更新|变化|对比|切换|适配|迁移|教程)|旧版(?:本|教程)|api\s*(?:调用|使用|接入|申请|教程|配置)|\binstall(?:ation)?\b|\bsetup guide\b/i
 const version=/\bv\s?\d+(?:\.\d+)*\b|(?:midjourney|stable ?diffusion|comfyui|controlnet|chatgpt|claude|gemini|gpt|runway|veo|kling|mj|sd|可灵|即梦|豆包|通义|深度求索|deepseek|seedance|sora)\s*[-v ]?\s*\d+(?:\.\d+)*|\d+\.\d+\s*(?:版|更新)|(?:最新版|新版本|全新版本|version \d+)/i
 const practical=/使用|安装|设置|教程|入门|实测|指南|攻略|推荐|参数|测评|评测|用法|模式|配置|对比|体验|操作|功能|版本|详解|使用方法|上手|最佳实践|插件|支持|用不了|更新|部署|tutorial|setup/i
 const lasting=/构图|创意|动画|运镜|字形|角色|图标|字体|分镜|后期|线稿|案例|调色|景深|配色|打光|布光|材质|版式|色彩|设计系统|动效|镜头|排版|光影|手绘|剪辑|故事板|海报|摄影|插画|原理|实践复盘/
 function deadline(text) {
  const parts=text.match(/(?:报名截至|活动截至|有效期至|截止日期|截止[至到]?|有效至|valid (?:until|through)|expires?(?: on)?)\s*[:：]?\s*(20\d\d)[年.\/-](\d{1,2})[月.\/-](\d{1,2})(?:日|号)?(?!\d)/i)
  if(!parts)return ''
  const iso=parts[1]+'-'+parts[2].padStart(2,'0')+'-'+parts[3].padStart(2,'0')
  const end=day(iso)
  return Number.isFinite(end)&&new Date(end*DAY).toISOString().slice(0,10)===iso?iso:''
 }
 function signal(r,date) {
  const t=String(r.title||'').normalize('NFKC').trim()
  const now=day(date)
  // Only explicit deadlines, not dates in examples in an article, can override import time.
  const due=deadline(t)
  if(due){
   if(day(due)<now&&!/延期|延长|取消截止|长期有效|永久有效/.test(t))return ['hide','已过截止日','标题中的截止日期是 '+due+'。']
   return
  }
  const age=now-day(r.savedAt)
  if(!Number.isFinite(age)||age<0)return
  const mem=(n,tag,why,level='hide')=>[level,tag,'收藏已满 '+n+' 天，'+why+'。']
  const week=bulletin.test(t)&&!/生成|自动化|自动整理|日报工具|做日报|搭建|如何|定时|制作|教你|工作流|教程|开发|原理|设计/.test(t)
  if(age>=cutoffs.fast){
   if(hot.test(t)&&!/永久有效|长期有效|如何设计|活动设计|防骗|避坑/.test(t))return mem(cutoffs.fast,'限时活动','限时优惠或体验资格可能已结束')
   if(week)return mem(cutoffs.fast,'往期资讯','榜单或快讯主要反映当时的情况')
  }
  if(age>=cutoffs.access){
   if(access.test(t)&&!/(?:免注册|无需注册|免费分享|开源免费|免费开源|免费模板|免费素材|永久免费|本地免费|免费商用|可商用)/.test(t))return mem(cutoffs.access,'使用渠道','申请方式、订阅价格或免费额度可能已有变化')
   if(release.test(t)&&!intent.test(t)&&!/运行只需|运行教程|本地运行|生成步骤/.test(t))return mem(cutoffs.access,'发布动态','新品发布或更新消息的时效较短')
  }
  if(age>=cutoffs.version){
   if(software.test(t))return mem(cutoffs.version,'安装与配置','安装步骤和运行环境可能已有变化','check')
   if((version.test(t)&&practical.test(t)&&!lasting.test(t))||release.test(t)||/(?:版本|插件|controlnet).{0,5}更新|更新.{0,10}新功能|排行榜|工具横评|安装包|快速在本地运行/i.test(t))return mem(cutoffs.version,'版本相关','功能、版本或评测结论值得重新核对','check')
  }
 }
 function evaluate(item,{date=new Date(),mode='auto'}={}){
  if(item.visibility==='hide')return {status:'hidden',label:'手动隐藏',reason:'你已将这条收藏隐藏。原文、笔记和星标仍保留。',manual:true}
  if(item.visibility==='keep')return {status:'kept',label:'长期保留',reason:'你已选择长期保留，不再自动筛选这条收藏。',manual:true}
  const hit=signal(item,date)
  if(!hit)return {status:'normal',label:'',reason:''}
  const [level,category,explanation]=hit
  const shield=item.starred||String(item.note||'').trim()
  const hidden=level==='hide'&&mode!=='label'&&!shield
  const protection=level==='hide'&&shield?'因为有星标或笔记，仍保留在列表。':''
  return {status:hidden?'hidden':'check',label:hidden?'可能过时':'待核实',category,reason:explanation+protection,manual:false}
 }
 globalThis.Timeliness=Object.freeze({evaluate,cutoffs})
})()

;
// Local, extractive supplements. Only sentences in the supplied materials become reading points.
(() => {
  'use strict'

  // A task has to be present. A platform, a product name or a broad tag such as
  // "设计" can never send a note to an existing guide on its own.
  const tasks = {
    'silent-ad': /(?:产品|商品)(?:广告|宣传片|短片|片)|广告(?:片|剪辑|节奏|卡点)|切镜.{0,10}字幕|卖点.{0,8}尾屏|product (?:ad|commercial)\b/i,
    'script-shots': /分镜|故事板|剧本.{0,10}(?:视频|镜头|提示词|改编)|镜头衔接|对白.{0,6}镜头|storyboard|shot list/i,
    'jump-weight': /动作张力|起跳|跳跃|蓄力.{0,8}落地|动作.{0,8}(?:重量感|爆发力)|jump animation/i,
    'search-transition': /一镜到底|界面转场|搜索框.{0,10}(?:过渡|展开|转场)|one[- ]take/i,
    'render-pilot': /白模|试渲染|(?:三维|3d|渲染|动效).{0,10}(?:样片|工时|工期|耗时)|render time/i,
    'local-edit': /局部(?:改图|修图|重绘|编辑|修改|替换|换物)|改图.{0,6}局部|只改.{0,8}(?:一处|局部|区域)|生成式填充|蒙版|遮罩|选区.{0,8}(?:重画|修复|替换)|\binpaint(?:ing)?\b|local image edit/i,
    'photo-cutout': /照片转(?:插画|绘)|街景.{0,8}插画|几何色块|复古插画|photo to illustration/i,
    'narrate-demo': /配音|口播|旁白|语音合成|字幕(?:同步|对齐|时间轴)|录屏.{0,10}(?:剪辑|字幕)|voice[- ]?over|subtitle sync/i,
    'brief-state': /交互需求|需求.{0,10}(?:验收|交互)|交互状态|状态设计|表单.{0,8}(?:校验|反馈|提交|状态)|空状态|失败重试|防重复提交|empty state/i,
    'product-gallery': /电商.{0,8}(?:图|设计|详情页)|商品图|商品主图|产品套图|(?:商品|产品)详情页|产品.{0,6}卖点图|product (?:gallery|listing images)/i,
    'character-turn': /三视图|正侧背|(?:角色|平面|2d).{0,8}(?:公仔|转3d|立体化)|角色多视角|character turnaround/i,
    'agent-team': /多(?:个\s*)?(?:智能体|agents?|ai.{0,6}(?:分工|协作))|智能体.{0,8}(?:分工|协作|调度)|multi[- ]agent/i,
    'model-test': /(?:训练|微调|评测).{0,8}lora|lora.{0,8}(?:训练|微调|评测)|模型对照测试|train(?:ing)? (?:a )?lora/i,
    'motion-handoff': /(?:网页|网站|交互)(?:动画|动效|特效)|微交互|缓动曲线|轮播(?:图|动画)|microinteraction|web animation/i,
    'figma-components': /语义变量|设计令牌|设计系统|组件库|组件.{0,8}(?:主题|复用|变量)|(?:figma|组件).{0,8}自动布局|design tokens?|design system/i,
    'brand-directions': /品牌(?:设计|重塑|提案|视觉|升级)|视觉(?:提案|方向)|首页.{0,8}(?:提案|风格)|brand identity|rebrand/i,
    'design-briefing': /灵感(?:日报|简报|收集|整理)|设计(?:日报|调研|委托)|每日灵感|design inspiration/i,
    'component-spec': /工程图|组件(?:拆解|标注|尺寸)|图层拆解|设计标注|标注图|component specs?/i,
    'prompt-builder': /提示词(?:生成器|表单|工具|插件|拼接)|(?:批量生图|表单).{0,6}提示词|prompt (?:builder|generator)/i,
    'poster-series': /系列海报|海报|主视觉|\bposters?\b/i,
    'relight-photo': /(?:更?换|替换|合成)背景|重新打光|重打光|人像(?:合成|布光)|光影匹配|relight(?:ing)?|background replacement/i,
    'lineart-color': /线稿|手绘.{0,6}(?:上色|放大)|插画上色|line[- ]?art/i,
    'material-type': /材质字|布艺字|珠宝字|立体字|字体.{0,6}(?:纹理|材质|质感)|字形.{0,6}深度图|text effect/i,
    'icon-family': /(?:技能|三维|3d|系列|成套|一套|统一)图标|图标(?:设计|风格|生成|统一)|icon (?:design|set)/i,
    'character-wardrobe': /换装|换姿势|人物造型|批量试装|角色(?:一致性|设定)|保持.{0,5}(?:人物|角色)一致|character consistency/i
  }

  // Other recurring tasks can stand alone, without being assigned to a
  // loosely related guide. The phrase names a topic, it makes no claims.
  const topics = [
    ['meetings', '会议纪要', '效率工具', /会议(?:纪要|记录|转写|摘要|总结)|会后待办|meeting (?:minutes|notes|summary)/i],
    ['sheets', '表格数据清洗', '效率工具', /数据清洗|(?:表格|excel|csv).{0,8}(?:清洗|去重|合并|拆分)|data cleaning/i],
    ['transcripts', '语音转写', '效率工具', /语音(?:转文字|识别|转写)|音频转(?:写|文字)|speech.to.text|transcription/i],
    ['notes', '笔记整理', '效率工具', /笔记(?:整理|归档|管理)|整理笔记|知识管理|note taking/i],
    ['papers', '论文阅读', '效率工具', /论文(?:阅读|精读|总结|摘要)|(?:阅读|精读|读懂)论文|文献综述|literature review/i],
    ['retrieval', '知识库检索', '模型与研究', /知识库.{0,8}(?:检索|问答|召回)|向量检索|检索增强|\brag\b|retrieval augmented/i],
    ['review', '代码审查', 'AI 编程', /代码(?:审查|评审|审核)|审查代码|code review/i],
    ['tests', '自动化测试', 'AI 编程', /单元测试|自动化测试|回归测试|unit test/i],
    ['camera', '镜头运动', '视频与动画', /运镜|镜头运动|运动镜头|推拉镜头|camera move/i],
    ['podcast', '播客制作', '视频与动画', /(?:制作|生成|录制|剪辑)播客|播客(?:录制|剪辑|生成|制作)|podcast (?:editing|production)/i],
    ['music', '音乐创作', '视频与动画', /(?:音乐|歌曲)(?:制作|生成|创作|编曲)|(?:生成|制作|创作|原创)(?:音乐|歌曲|配乐)|作曲|编曲|配乐|music generation/i],
    ['audio', '音频降噪', '视频与动画', /(?:音频|录音|人声|音轨|音声).{0,6}(?:降噪|去噪|底噪)|去除底噪|audio denois/i],
    ['video-cleanup', '视频修复', '视频与动画', /视频(?:修复|补帧|去噪|超分)|老片修复|video restoration/i],
    ['packaging', '包装设计', '平面与品牌', /包装(?:设计|排版|配色)|产品包装|packaging design/i],
    ['logo', '标志设计', '平面与品牌', /(?:logo|标志)(?:\s*设计|生成|制作)|设计(?:品牌)?标志|logo design/i],
    ['modeling', '三维建模', '三维与空间', /(?:三维|3d|角色|场景|硬表面)建模|建模流程|3d model(?:ing|ling)/i]
  ]

  const clean = value => String(value ?? '').slice(0,48000)
    .replace(/!?\[[^\]\n]*\]\(https?:\/\/[^\s)]*\)/gi, ' ')
    .replace(/(?:https?:\/\/|www\.|\b(?:[a-z0-9-]+\.)+(?:com|cn|tv|co|org|net|ai|io|me|app)\b)[^\s，。！？；、）】」》]*/gi, ' ')
    .replace(/<[^<>\n]{1,150}>/g, ' ').trim()
  const canonical = text => text.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '')
  const promo = /一键三连|点赞.{0,4}(?:收藏|转发|关注)|(?:记得|欢迎|记住|赶快|点击|点个|请)关注|关注(?:我|我们|公众号|博主|后|作者|一下)|私信.{0,10}(?:领取|获取|发你)|评论区.{0,10}(?:见|置顶|链接|领取)|扫码|加群|长按识别|复制.{0,10}打开|打开.{0,8}(?:查看|搜索)|点击.{0,8}(?:原文|链接|领取)|更多内容请|快来看看|^(?:大家好|感谢观看|求三连|链接|查看原文|免责声明|下期再见|本期教你|这期教你)|follow me|subscribe to|link in bio|click here/i
  const labels = ['做法','注意','结果','要点']
  function classify(text) {
    if (/注意|避免|不要|不能|切勿|必须先|限制|缺点|误差|导致|否则|容易|风险|可能会|小心|不建议|务必|警惕|谨慎|\b(?:avoid|warning|caution|never|do not|don't)\b/i.test(text)) return '注意'
    if (/实测|结果|最终|对比发现|相比|减少了?|降低了?|提高了?|提升了?|节省|耗时|缩短|下降|增加了|结论|\b(?:results?|measured|increased|decreased|reduced)\b/i.test(text)) return '结果'
    if (/先|再|然后|最后|将|建议|设置|选择|保持|固定|调整|把|(?:^|[，,使采选利])用|检查|对比|导出|导入|保存|测试|记录|添加|移到|放在|控制|替换|选取|分成|设为|按照|尝试|锁定|对齐|保留|拆成|创建|写出|标注|拆分|只改|只换|只动|\b(?:use|set|start|keep|lock|add|check|select|try|first|then|split|test)\b/i.test(text)) return '做法'
    return '要点'
  }

  function extract(row, title) {
    const seen = new Set([canonical(title)]), points = []
    const fields = [row.summary, ...(Array.isArray(row.points) ? row.points : []), row.body]
    for (const field of fields) {
      if (typeof field !== 'string' || !field) continue
      const sentences = clean(field).split(/[\r\n]+|(?<=[。！？；])|(?<=[.!?;])\s+/)
      for (const part of sentences) {
        const text = part.trim().replace(/^(?:#{1,6}|[-*>•]+|\d{1,2}[、.)）]|【(?:视频介绍|本期内容|本期视频|内容简介)】)\s*/, '').replace(/\s+/g,' ')
        if (!text || text.length>240 || /(?:…|\.{3}|[？?:：])$/.test(text) || /^(?:(?:#\S+\s*)+|【[^】]*】)$/.test(text) || promo.test(text)) continue
        const norm = canonical(text)
        if (norm.length<5 || !/\p{L}/u.test(norm) || seen.has(norm)) continue
        const label = classify(text)
        if (label==='要点' && norm.length<9) continue
        seen.add(norm)
        const score = (label==='要点'?0:3) + (/\d/.test(text)?2:0) + (norm.length>=10&&text.length<=120?2:0) + (field===row.summary?1:0)
        points.push({text, label, score})
        if (points.length===120) return points
      }
    }
    return points
  }

  // Unknown topics get a deterministic local note key, independent of sort
  // order, folder and platform. Do not collapse arbitrary items into "其他".
  function topicKey(text) {
    let n = 2166136261
    for (const c of text) n = Math.imul(n ^ c.codePointAt(0), 16777619)
    return 'note-'+(n>>>0).toString(36)
  }
  function findTopic(row, title, points, guides) {
    const heading = title.normalize('NFKC')
    const tags = Array.isArray(row.tags) ? row.tags.join(' ').normalize('NFKC') : ''
    const body = points.map(p=>p.text).join('\n').slice(0,5000).normalize('NFKC')
    const group = row.group || row.topic || '其他'
    // A clear heading beats a passing mention in the body. The category
    // only helps break ties once an actual task has matched.
    const score = pattern => {
      const h = heading.match(pattern), b = body.match(pattern), t = tags.match(pattern)
      if (!h && !b && !t) return 0
      return (h?12:0) + (b?6:0) + (t?4:0) + Math.min(5,(h||b||t)[0].length)/3
    }
    let best = 0, match
    for (const guide of guides) {
      if (heading && heading===guide.title) return {guideId:guide.id,key:'guide-'+guide.id,title:guide.title,group:guide.group}
      const pattern = Object.hasOwn(tasks, guide.id) && tasks[guide.id]
      if (!pattern) continue
      let rank = score(pattern)
      if (!rank) continue
      if (group===guide.group) rank++
      if (rank>best) {
        best=rank
        match={guideId:guide.id,key:'guide-'+guide.id,title:guide.title,group:guide.group}
      }
    }
    for (const [id,name,category,pattern] of topics) {
      const rank = score(pattern)
      if (rank>best) {
        best=rank
        match={guideId:'',key:'topic-'+id,title:name,group:category}
      }
    }
    if (match) return match
    const useful = title.replace(/^[#\s]+|(?:经验分享|使用教程|操作指南|入门教程|教程|技巧|实战|笔记|方法|攻略|分享|复盘)[！!。.\s]*$/g,'').trim()
    const named = canonical(useful).length>=3 && !promo.test(useful) &&
      !/^(?:ai|ai工具|ai绘画|ai设计|ai视频|chatgpt|codex|claude|figma|comfyui|photoshop|midjourney|blender|stablediffusion|未命名.*|我的收藏|摘录.*|读书笔记|新建文档)$/i.test(canonical(useful))
    const subject = named ? useful : points[0].text.split(/[，。、!?！；]/)[0] || points[0].text
    const name = subject.length<=32 ? subject : subject.slice(0,31)+'…'
    return {guideId:'',key:topicKey(named ? canonical(useful) : canonical(points[0].text)),title:name,group}
  }

  // Keep differences in numbers and negation. Minor punctuation or phrasing
  // changes in cross-posts should not take up a second reading slot.
  function fingerprint(text) {
    const normalized = text.normalize('NFKC').toLowerCase()
    const key = canonical(normalized.replace(/^(?:建议|请|首先|第一步|接下来|然后)[,，\s]*/, ''))
    const facts = (normalized.match(/[-+]?\d+(?:\.\d+)?%?|不|无|勿|未|别|避免|禁止|\b(?:no|not|never|avoid)\b/g)||[]).join('|')
    const pairs = new Set()
    for(let i=1;i<key.length;i++) pairs.add(key.slice(i-1,i+1))
    return {key,facts,pairs}
  }
  function similar(a,b) {
    if (a.facts!==b.facts) return false
    if (a.key===b.key) return true
    let common=0
    for(const pair of a.pairs) if(b.pairs.has(pair)) common++
    return 2*common/(a.pairs.size+b.pairs.size)>.84
  }
  function select(candidates) {
    const chosen=[], sources=new Set(), kinds=new Set()
    // Prefer a new source and a useful mix of instructions, caveats and findings.
    for (let i=0;i<6;i++) {
      let best=-1, next
      for (const c of candidates) {
        if (c.skip) continue
        const score=c.score+(sources.has(c.id)?0:5)+(kinds.has(c.label)?0:3)
        if (score<=best) continue
        c.fp ||= fingerprint(c.text)
        if (chosen.some(p=>similar(p.fp,c.fp))) { c.skip=true; continue }
        best=score
        next=c
      }
      if (!next) break
      next.skip=true
      sources.add(next.id)
      kinds.add(next.label)
      chosen.push(next)
    }
    return chosen.sort((a,b)=>labels.indexOf(a.label)-labels.indexOf(b.label)||a.order-b.order)
      .map(p=>[p.label,p.text])
  }

  function collect(rows=[],guides=[]) {
    const groups = new Map(), used = new Set()
    for (const row of rows) {
      if (!row || row.id==null || used.has(row.id) || row.deleted || row.visibility==='hide') continue
      const title=clean(row.title).replace(/\s+/g,' ')
      const points=extract(row,title)
      if (!points.length) continue
      const topic=findTopic(row,title,points,guides)
      used.add(row.id)
      if (!groups.has(topic.key)) groups.set(topic.key,{...topic,sources:[],points:[]})
      const entry=groups.get(topic.key)
      entry.sources.push(row.id)
      for (const p of points) entry.points.push({...p,id:row.id,order:entry.points.length})
    }
    return [...groups.values()].map(entry=>({...entry,points:select(entry.points)}))
  }
  globalThis.Supplements=Object.freeze({collect})
})()

;
// The written plays are bundled with the page. Only local additions use extractive grouping.
(()=>{
 'use strict'
 const norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}\s]/gu,'')
 const aliases={
  'silent-ad':'产品视频 商品视频 产品短片 广告短片 短片广告 产品宣传 卖货 短片脚本 商品广告 12秒 节奏 切镜 广告',
  'script-shots':'写剧本 拆镜头 剧本转分镜 电影 脚本 对白 镜头表 连贯 运镜 漫画 分镜',
  'jump-weight':'角色运动 起跳 动作提示词 动作自然 张力 起落 生硬 动作僵硬 角色僵硬 重量感',
  'search-transition':'转场 丝滑 一镜到底 连续镜头 UI动效',
  'render-pilot':'三维动画 3D动画 长片 样片 渲染工时 预算 估时 试片',
  'poster-series':'海报 主视觉 随拍 系列感 风格一致 海报设计 海报排版 宣传画',
  'relight-photo':'换背景 换场景 背景融合 打光 重打光 补光 假光 灯光 光照 受光 阴影 合成 光线 光不对 贴上去',
  'lineart-color':'线稿 着色 上色 提高清晰度 高清 修复细节 放大 描线 细线',
  'material-type':'材质字 文字设计 字体 立体字 珠宝字 标题字 字效 质感',
  'icon-family':'图标 icon 图标统一 一组图标 小图标 图标风格',
  'character-wardrobe':'人物一致性 换衣 人物一致 角色一致 角色统一 人物统一 同一个人 同一个角色 换姿势 换装 保持长相 角色不变 脸不变 变脸 人物穿搭',
  'motion-handoff':'网页动画 网页特效 网站特效 网站动效 网页交互 交互动画 复现动效 交互动效 滚动动效',
  'figma-components':'组件 设计变量 设计系统 Figma 可编辑 换肤 切换主题 深浅色',
  'brand-directions':'品牌视觉 品牌设计 品牌提案 品牌升级 logo VI 品牌方向',
  'design-briefing':'整理灵感 日报 灵感管理 每日灵感 灵感收集 设计委托',
  'component-spec':'图解 组件标注 工程图 图表 标尺寸 标注图 信息图',
  'prompt-builder':'复用提示词 批量生成 提示词模板 提示词插件 重复操作 生图提示词',
  'local-edit':'局部 修改图片 局部重绘 局部改图 改糊 改图 修图 替换物体 替换局部 只改 换东西 变糊 保留细节 原图不变 蒙版 遮罩',
  'photo-cutout':'复古插画 照片变插画 照片转插画 转绘 插画 插画风 街景',
  'narrate-demo':'字幕对齐 字幕配音 录屏演示 视频讲解 音画同步 字幕 口播 配音',
  'brief-state':'交互设计 写需求 验收用例 需求分析 交互状态 需求文档',
  'product-gallery':'电商图 套图 电商海报 商品主图 电商主图 产品图 产品套图 详情页',
  'character-turn':'正侧背 三视图 角色多视角 公仔 玩偶 2转3 2d转3d',
  'agent-team':'智能体协作 多智能体 agent分工 多人协作 并行任务',
  'model-test':'训练lora 模型选择 训练模型 如何选模型 要不要训练 模型对比 横评'
 }
 const order='silent-ad relight-photo poster-series motion-handoff prompt-builder script-shots local-edit material-type figma-components render-pilot jump-weight character-wardrobe product-gallery component-spec design-briefing search-transition photo-cutout brand-directions brief-state icon-family narrate-demo lineart-color character-turn agent-team model-test'.split(' ')
 const weight=(g)=>{let n=order.indexOf(g.id);return n<0?order.length:n}
 function compile(guides,records,extras,book={}){
  const byId=new Map(records.map(r=>[r.id,r]))
  const enabled=guides.filter(g=>g.sources.every(id=>byId.has(id)))
  const sections=globalThis.Supplements.collect(extras,enabled)
  let all=[...enabled].sort((a,b)=>weight(a)-weight(b))
  for(let s of sections)if(!s.guideId&&s.points.length){
   all.push({id:'extra-'+s.key,group:s.group,title:s.title,keywords:[],lead:s.points[0][1],kind:'extract',sources:[],steps:[],fixes:[]})
  }
  return all.map(g=>{
   const additions=sections.filter(s=>s.guideId?s.guideId===g.id:'extra-'+s.key===g.id)
   const extraIDs=[...new Set(additions.flatMap(s=>s.sources))].filter(id=>byId.has(id))
   const refs=[...new Set([...g.sources,...extraIDs])].map(id=>byId.get(id))
   const savedAt=refs.map(x=>x.savedAt).sort().at(-1)||''
   const memo=book[g.id]||{}
   return {...g,refs,savedAt,extraIDs,additions:additions.flatMap(s=>s.points),read:!!memo.read,starred:!!memo.starred,hidden:!!memo.hidden,note:memo.note||''}
  })
 }
 function score(g,term){
  let q=norm(term)
  if(!q)return 1
  const titles=norm(g.title),words=g.keywords.map(norm),tags=(aliases[g.id]||'').split(' ').map(norm).filter(Boolean)
  const notes=norm([g.lead,g.input,g.example,g.check,g.prompt,g.note,...g.steps.flat(),...g.fixes.flat(),...g.additions.flat()].join(' '))
  const subject=norm(g.group)
  if(q===titles)return 9999
  let n=titles.includes(q)?80:0
  if(subject.includes(q))n+=15
  if(notes.includes(q))n+=10
  if(words.some(w=>w.includes(q)))n+=28
  const found=[...new Set([...tags,...words,subject])].filter(w=>w.length>=2&&q.includes(w))
  for(const w of found)n+=(tags.includes(w)?12:6)+w.length**2*2+(w===q?30:0)
  if(q.length>2){
   const parts=q.match(/[a-z0-9]+/g)
   const grams=new Set(Array.from(q,(_,i)=>q.slice(i,i+2)).filter(s=>/^[\u3400-\u9fff]{2}$/.test(s)&&!['如何','制作','一个','怎么','做成','一个','什么','想做','需要','再看','可以','怎样','一个','的图','让我','我想','帮我','能不','能用','能让','需要','生成'].includes(s)))
   for(const w of grams)if(titles.includes(w)||words.some(k=>k.includes(w))||tags.some(k=>k.includes(w)))n+=6
   for(const w of parts||[])if(/[a-z]/.test(w)&&w.length>=3&&words.includes(w))n+=9
  }
  return n
 }
 function matchArea(areas,q){
  const term=norm(q).replace(/^(?:如何使用|怎么用|怎么使用|如何用)/,'').replace(/(?:可以做什么|能做什么|有什么用|怎么用|能干什么|的作用|教程|有哪些功能|有什么能力|怎么选|的核心能力|的核心功能|可以干嘛)$/,'')
  return areas.find(area=>area.tools.some(w=>norm(w)===term))
 }
 function search(list,q,areas=[]){
  if(!q.trim())return list
  const scored=list.map(g=>[g,score(g,q)]).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1])
  const min=Math.min(18,(scored[0]?.[1]||0)*.14)
  const direct=scored.filter(([,n])=>n>=min).map(([g])=>g)
  const related=matchArea(areas,q)?.routes.map(([,id])=>list.find(g=>g.id===id)).filter(Boolean)||[]
  return [...new Set([...direct,...related])]
 }
 const day=d=>Date.parse(d.slice(0,10))/86400000
 function daily(list,date,options,editions={}){
  let pool=list.filter(g=>!g.hidden&&(!g.savedAt||day(g.savedAt)<=day(date)))
  const byId=new Map(pool.map(g=>[g.id,g]))
  const limit=Math.min(pool.length,options.limit)
  let chosen=(editions[date]||[]).map(id=>byId.get(id)).filter(Boolean).slice(0,limit)
  const recent=new Set(Object.keys(editions).filter(k=>day(date)-day(k)>0&&day(date)-day(k)<=2).flatMap(k=>editions[k]))
  const start=((day(date)-day('2026-12-21'))*5%Math.max(1,pool.length)+pool.length)%Math.max(1,pool.length)
  while(chosen.length<limit){
   let best=null,highest=-Infinity
   for(const [index,g] of pool.entries()){
    if(chosen.includes(g))continue
    const orderPenalty=(index-start+pool.length)%pool.length
    const rank=(options.interests.includes(g.group)?46:0)+(g.starred?14:0)-(g.read?23:0)-(recent.has(g.id)?62:0)-chosen.filter(c=>c.group===g.group).length*18-orderPenalty*.66+(g.extraIDs.length&&day(date)-day(g.savedAt)<4?24:0)
    if(rank>highest){highest=rank;best=g}
   }
   if(!best)break
   chosen.push(best)
  }
  return chosen
 }
 const plain=s=>String(s||'').replace(/([\\<>#\[\]*_`])/g,'\\$1')
 function mapText(areas,list){
  return areas.map(a=>{
   const routes=a.routes.map(([t,id])=>[t,list.findIndex(g=>g.id===id)]).filter(([,i])=>i>=0)
   if(!routes.length)return ''
   return '### '+a.title+'\n\n'+a.lead+'\n\n'+a.choice+'\n\n'+routes.map(([t,i])=>'- '+t+' → 第 '+(i+1)+' 篇　'+list[i].title).join('\n')+'\n\n'
  }).join('')
 }
 function markdown(list,title,areas=[]){
  return '# 拾知 · '+plain(title)+'\n\n'+list.length+' 篇 · '+Object.entries({synthesis:'篇综合方法',original:'篇延伸实作',extract:'组新增摘编'}).map(([k,name])=>[list.filter(g=>g.kind===k).length,name]).filter(([n])=>n).map(([n,name])=>n+' '+name).join('，')+'。\n\n综合方法依据收藏简介重组。延伸实作从标题提炼选题，步骤、示例与提示词为原创建议。新增摘编在本地按主题归并材料中的关键句。\n\n'+(areas.length?'## 能力地图\n\n'+mapText(areas,list)+'---\n\n':'')+list.map((g,i)=>{
   let lines=['## '+(i+1)+'. '+plain(g.title),plain(g.group)+' · '+(g.kind==='original'?'延伸实作':g.kind==='extract'?'新增摘编':'综合方法'),plain(g.lead)]
   if(g.input)lines.push('**准备材料**　'+plain(g.input), ...g.steps.map(([a,b],j)=>(j+1)+'. **'+plain(a)+'**　'+plain(b)),'**实作示例**　'+plain(g.example),'### 可复制的提示词',plain(g.prompt),'### 常见问题',...g.fixes.map(([a,b])=>'- **'+plain(a)+'**　'+plain(b)),'**验收**　'+plain(g.check))
   if(g.additions.some(([,b])=>b!==g.lead))lines.push('### 材料要点',...g.additions.filter(([,b])=>b!==g.lead).map(([a,b])=>'- **'+plain(a)+'**　'+plain(b)))
   if(g.note)lines.push('**我的笔记**　'+plain(g.note))
   return lines.join('\n\n')
  }).join('\n\n---\n\n')+'\n'
 }
 globalThis.Studio=Object.freeze({compile,daily,search,markdown,matchArea})
})()

;
// Merge complete JSON snapshots after a failed optimistic write. Never use a
// device clock to decide which edit won. Render all user strings as text.
;(() => {
  'use strict'
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x)
  const safe = k => k !== '__proto__' && k !== 'constructor' && k !== 'prototype'
  const own = (x,k) => x && Object.hasOwn(x,k) ? x[k] : undefined
  const same = (a,b) => a === b || (a && b && typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b))
  const separator = '\n\n〔另一台设备的修改〕\n\n'

  function notes(base,local,remote) {
    if (!local || remote.includes(local)) return remote
    if (!remote || local.includes(remote)) return local
    // Keep a shared starting note once. Preserve formatting inside both edits.
    const prefix = typeof base === 'string' && local.startsWith(base) && remote.startsWith(base) ? base : ''
    const versions = remote.includes(separator) ? [remote,local] : [local,remote]
    const parts = versions.flatMap(v=>v.slice(prefix.length).split(separator))
    return prefix + [...new Set(parts.filter(Boolean))].join(separator)
  }

  const resettable = new Set(['visibility','reference','shortTitle'])
  function fields(base,local,remote,sparse=false) {
    const out = {}
    for (const k of new Set([...Object.keys(remote),...Object.keys(local)])) {
      if (!safe(k)) continue
      const b=own(base,k), l=own(local,k), r=own(remote,k)
      let value
      // Old clients omit fields they don't recognize. Explicit false or ''
      // clears an ordinary value. Visibility reverts by removing the key.
      if (sparse && !resettable.has(k) && (l===undefined || r===undefined)) value=l===undefined?r:l
      else if (same(l,r) || same(b,r)) value=l
      else if (same(b,l)) value=r
      else if (object(l) && object(r)) value=fields(object(b)?b:{},l,r,sparse)
      else if (k==='note' && typeof l==='string' && typeof r==='string') value=notes(b,l,r)
      else if ((k==='tags' || k==='interests') && Array.isArray(l) && Array.isArray(r)) {
        const original = new Set(Array.isArray(b)?b:[])
        value = [...new Set([...l,...r])].filter(x=>!original.has(x) || l.includes(x) && r.includes(x))
      } else if (b===undefined && (l==='' || l===false || Array.isArray(l) && !l.length)) value=r
      else value=l ?? r // Ordered arrays (editions, references, points) are atomic.
      if (value!==undefined) out[k]=value
    }
    return out
  }

  function urlKey(row) {
    if (typeof row.url !== 'string' || !row.url) return ''
    try {
      const u = new URL(row.url)
      if (!/^https?:$/.test(u.protocol) || u.username || u.password) return ''
      return globalThis.InboxIO?.key(row) || u.href
    } catch { return '' }
  }
  const valid = row => object(row) && typeof row.id==='string' && row.id && safe(row.id)
  function items(base,local,remote,seeds,aliases) {
    const prior = new Map(base.filter(valid).map(r=>[r.id,r]))
    const urls = new Map()
    for (const row of prior.values()) {
      const key=urlKey(row)
      if (key) urls.set(key,row.id)
    }
    function index(rows) {
      const records = new Map(rows.filter(valid).map(r=>[r.id,r]))
      // A backup restore can regenerate UUIDs for non-seed bookmarks.
      for (const [id,row] of records) {
        if (prior.has(id)) continue
        const old=urls.get(urlKey(row))
        if (old && !records.has(old)) {
          records.delete(id)
          records.set(old,{...row,id:old})
          aliases.set(id,old)
        }
      }
      return records
    }
    const left=index(local), right=index(remote)
    const result=[], seen=new Map()
    const priority=id=>seeds.has(id)?3:prior.has(id)?2:right.has(id)?1:0
    for (const id of new Set([...right.keys(),...left.keys()])) {
      const b=prior.get(id), l=left.get(id), r=right.get(id)
      let row
      if (!l || !r) {
        if (b && same(b,l||r)) continue
        // Hard delete vs. a concurrent edit: keep the edited copy recoverable.
        row=b?{...(l||r),deleted:true}:{...(l||r)}
      } else row=fields(b||{},l,r,true)

      const key=urlKey(row)
      if (!key && row.url) row.url=''
      if (row.reference && (!Array.isArray(row.reference) || !urlKey({url:row.reference[1]}))) delete row.reference
      if (!key || !seen.has(key)) {
        if (key) seen.set(key,result.length)
        result.push(row)
      } else {
        // Independently imported URLs may have different IDs. Keep seed IDs
        // for guide references, then base IDs, then the already-synced ID.
        const i=seen.get(key), other=result[i]
        const [keep,extra]=priority(id)>priority(other.id)?[row,other]:[other,row]
        result[i]=fields({},keep,extra)
        aliases.set(extra.id,keep.id)
      }
    }
    return result
  }

  function merge(base,local,remote) {
    const [b,l,r]=[base,local,remote].map(x=>object(x)?x:{})
    const headers = ({items,seeds,preferences,book,history,editions,...rest}) => rest
    const out=fields(headers(b),headers(l),headers(r),true)
    // Older snapshots can omit an entire namespace.
    for (const k of ['book','preferences','history','editions']) {
      const prior=object(b[k])?b[k]:{}
      out[k]=fields(prior,object(l[k])?l[k]:prior,object(r[k])?r[k]:prior,k==='preferences')
    }
    const seeds = new Set([b,r,l].flatMap(x=>Array.isArray(x.seeds)?x.seeds:[]))
    const before = Array.isArray(b.items)?b.items:[]
    const aliases = new Map()
    out.items=items(before,Array.isArray(l.items)?l.items:before,Array.isArray(r.items)?r.items:before,seeds,aliases)
    const canonical = id => aliases.get(aliases.get(id)) || aliases.get(id) || id
    out.seeds = [...new Set([...seeds].map(canonical))]
    for (const [date,list] of Object.entries(out.history)) {
      if (Array.isArray(list)) out.history[date]=list.map(x=>object(x) && x.id ? {...x,id:canonical(x.id)} : canonical(x))
    }
    // Detach every nested value, including unchanged fields and extension data.
    return JSON.parse(JSON.stringify(out,(k,v)=>safe(k)?v:undefined))
  }
  globalThis.DeskMerge=Object.freeze({merge})
})()

;
(()=>{
'use strict'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const main=$('#view'),side=$('#sidebar'),modal=$('#modal'),topbar=$('#topbar')
const esc=t=>String(t??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const web=s=>{try{let u=new URL(s);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}}
const ic=(name,n=18,cl='')=>`<svg class="ic ${cl}" width="${n}" height="${n}" aria-hidden="true"><use href="#i${name}"/></svg>`
const btn=(act,label,icon='',cl='',data='',sz=17)=>`<button type="button" class="${cl}" data-do="${act}" ${data}>${icon?ic(icon,sz):''}${label}</button>`
const ib=(act,label,icon,data='',sz=18,cl='')=>btn(act,'',icon,'iconbtn '+cl,'title="'+esc(label)+'" aria-label="'+esc(label)+'" '+data,sz)
const sourceNames={xhs:'小红书',bili:'B 站',wx:'微信公众号',x:'X',other:'其他来源'}
const svg=body=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+body+'</svg>'
const logos={
 xhs:svg('<rect width="24" height="24" rx="6.4" fill="#fa2444"/><text x="12" y="14.9" text-anchor="middle" font-size="7.3" font-weight="800" fill="white">小红书</text>'),
 bili:svg('<rect width="24" height="24" rx="6.2" fill="#fa80a4"/><g fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round"><rect x="4.4" y="7.8" width="15.2" height="10.9" rx="2.8"/><path d="m8 4.5 3 3m5-3-3 3M9 12v2.4m6-2.4v2.4"/></g>'),
 wx:svg('<rect width="24" height="24" rx="6" fill="#09bc5a"/><path fill="white" d="M6 14Q3 12 3 9q0-5.4 7-5.4 5.7 0 6.7 5C12 7.9 8 11.4 9 15l-1.2-.2L5 16.7z"/><path fill="white" d="M18.8 18l.5 2.4-2.6-1.4-1.4.2C7.8 19 8.1 9.5 15.5 9.5c6 0 7.8 5.3 3.3 8.5"/><g fill="#09bc5a"><circle cx="7.5" cy="8.1" r="1"/><circle cx="12.5" cy="8.1" r="1"/><circle cx="13.5" cy="13" r=".85"/><circle cx="17.6" cy="13" r=".85"/></g>'),
 x:svg('<rect width="24" height="24" rx="6" fill="#121212"/><path fill="white" d="M5 5h4.9l3.6 5.1L18 5h1.6l-5.4 6.1L20 19h-4.9l-4-5.6-5 5.6H4.5l5.9-6.6zm2.4 1.3 8.4 11.4h1.8L9.1 6.3Z"/>'),other:ic('Link2')
}
const logo=s=>`<span class="platform">${logos[s]||logos.other}</span>`
const groups=['视频与动画','界面与交互','图像生成','平面与品牌','三维与空间','设计工作流']
const topics=['智能体','AI 编程','效率工具','模型与研究','行业动态','其他'],categories=[...groups,...topics]
const color=['#ec8051','#8195ef','#36ae94','#c587bd','#e7ae47','#7a9bc6']
const covers={'视频与动画':8,'界面与交互':1,'图像生成':2,'平面与品牌':6,'三维与空间':7,'设计工作流':3,'智能体':0,'AI 编程':1,'效率工具':3,'模型与研究':4,'行业动态':5,'其他':6}
const getGroup=r=>r.group||r.topic
const label=r=>r.shortTitle||r.title||(r.url?new URL(r.url).hostname:'未命名笔记')
const art=r=>{let n=covers[getGroup(r)]??6;if(/西游|国风动画/.test(r.title))n=2;else if(/Blender|三维|工程图/i.test(label(r)))n=7;else if(/Shader|特效|动效|玻璃/.test(label(r)))n=4;else if(/可灵|提示词/.test(label(r))&&n===8)n=5;else if(/Lovart/.test(label(r)))n=0;return n}
function infer(r,d){
 let text=[r.title,r.summary,r.body?.slice(0,200),...(r.tags||[])].join(' ')
 if(/3D|三维|建模|blender|C4D/i.test(text))return groups[4]
 if(/交互|\bUI\b|网页|界面|组件|Figma|原型/i.test(text))return groups[1]
 if(/海报|排版|字体|平面设计|品牌|logo|标志设计|图标/i.test(text))return groups[3]
 if(/视频|转场|可灵|分镜|动画|动效|剪辑|seedance|运镜|镜头|宣传片|kling/i.test(text))return groups[0]
 if(/出图|生图|图片|绘图|绘画|图像|插画|修图|midjourney|comfyui|sdxl|stable diffusion|banana/i.test(text))return groups[2]
 return d.topic==='图像与视频'?groups[5]:d.topic
}
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const today=()=>iso(new Date()), dateObj=d=>new Date(d+'T12:00:00')
const shift=(d,count)=>{let x=dateObj(d);x.setDate(x.getDate()+count);return iso(x)}
const dateCN=d=>dateObj(d).toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).replace('星期','  星期')
const dateSaved=r=>{let d=new Date(r.savedAt);if(r.approx)return d.getFullYear()+' 年或更早';return d.toLocaleDateString('zh-CN',{year:'numeric',month:'short',day:'numeric'})}
const defaultPrefs={interests:groups.slice(),limit:5,layout:'list',name:SEED.name||'我的工作台',aging:'auto'}
let state={items:structuredClone(SEED.rows),preferences:defaultPrefs,history:{},seeds:SEED.rows.map(r=>r.id)}
let folder='',category='',view=launchView,date=today(),query='',filter='全部',sort='最近收藏',nShown=36,active=null,seq=[],db,volatile=false,timer,lastToday=today()
const prefs=()=>state.preferences
const ageTabs={hidden:'已隐藏',check:'待核实',kept:'长期保留'}
const listed=()=>state.items.filter(r=>!r.deleted)
let ageTab='hidden',statuses=new Map()
function assess(){
 const opts={date:today(),mode:prefs().aging}
 statuses=new Map(listed().map(r=>[r.id,Timeliness.evaluate(r,opts)]))
}
const statusOf=r=>statuses.get(r.id)??Timeliness.evaluate(r,{mode:prefs().aging})
const visible=r=>!r.deleted&&statusOf(r).status!=='hidden'
const canRecommend=r=>visible(r)&&statusOf(r).status!=='check'
function timeBadge(r){
 const info=statusOf(r)
 if(!info.label)return ''
 return btn('timeitem',esc(info.label),'','chip lifechip '+info.status,keyId(r.id)+' title="'+esc(info.reason)+'"')
}
function timeActions(r){
 const info=statusOf(r)
 const action=(value,label,icon)=>btn('visibility',label,icon,'',keyId(r.id)+' data-choice="'+value+'"',15)
 const reset=action('auto','恢复自动判断','RotateCcw')
 const keep=action('keep','长期保留','ShieldCheck')
 const hide=action('hide','手动隐藏','Archive')
 if(info.status==='hidden')return action('keep','恢复显示并保留','Undo2')+(info.manual?reset:'')
 if(info.status==='kept')return reset+hide
 return keep+hide
}
function timeControls(r,compact=false){
 const info=statusOf(r)
 const note=info.status==='check'?'核实前不进每日简报。':info.status==='hidden'?'仅在时效管理中显示。':''
 return `<div class="life-actions ${compact?'compactlife':''}">${info.reason?`<span><b>${esc(info.category||info.label)}</b>${esc(info.reason+note)}</span>`:''}<div>${timeActions(r)}</div></div>`
}
function showTiming(r){
 active=null
 show('时效标记','<div class="dialogbody"><h3>'+esc(label(r))+'</h3>'+timeControls(r)+'<p class="tiny">长期保留会跳过时效筛选。手动隐藏会同步到其他设备，随时可以恢复。</p></div>')
}
function timingMode(){
 return `<select aria-label="时效筛选方式" name="aging">${opt('auto','自动隐藏',prefs().aging)}${opt('label','仅加标签',prefs().aging)}</select>`
}
function manageHeader(){
 const all=listed().filter(matchesQuery)
 const count=k=>all.filter(r=>statusOf(r).status===k).length
 const tabs=Object.entries(ageTabs).map(([k,name])=>btn('timefilter',name+' <span>'+count(k)+'</span>','',ageTab===k?'active':'','data-key="'+k+'" aria-pressed="'+(ageTab===k)+'"')).join('')
 return `<section class="rules">
 <div class="rules-top"><div><h3>${ic('CalendarClock',19)}时效筛选</h3><p>按标题和收藏时间每天重新判断。隐藏不会删除原文或笔记。</p></div>${timingMode()}</div>
 <details><summary>哪些内容会被筛选？</summary>
 <ul><li>已过标题写明的截止日期，或限时优惠、限量内测、往期热榜收藏满 30 天，默认隐藏。</li>
 <li>免费渠道、订阅价格、发布消息等收藏满 90 天，默认隐藏。</li>
 <li>安装配置、版本用法与评测满 180 天，标记为「待核实」。构图、配色和分镜等方法不会只因年限被隐藏。</li>
 <li>自动筛选会保护星标和有笔记的内容。选择「仅加标签」后，原本会自动隐藏的内容也会出现在「待核实」。手动选择始终优先。</li>
 <li>「已隐藏」和「待核实」都不进入简报。选择「长期保留」可恢复推荐资格。规则不联网核验实际可用性。</li></ul></details></section>
 <div class="time-tabs">${tabs}</div>`
}
function manageEmpty(){
 const msg=query?'这个分组中没有匹配项。':ageTab==='check'?'目前没有需要核实的收藏。':ageTab==='kept'?'点收藏右侧的「…」，选择「长期保留」。':prefs().aging==='label'?'已开启仅加标签。自动标记的内容可在「待核实」查看。':'隐藏的收藏会留在这里，随时可以恢复显示。'
 return '<section class="empty">'+ic('Inbox',36)+'<h3>'+ageTabs[ageTab]+'列表为空</h3><p>'+msg+'</p></section>'
}
function setVisibility(id,value){
 const r=one(id)
 if(!r||!['keep','hide','auto'].includes(value))return
 if(value==='auto')delete r.visibility
 else r.visibility=value
 if(modal.open)close()
 updated()
 const result=statusOf(r).status
 toast(result==='hidden'?'已隐藏，可在「时效管理」恢复':result==='kept'?'已恢复显示并长期保留':result==='check'?'已恢复自动判断，当前标为待核实':'已恢复自动判断')
}
function manageHidden(){
 const term=query
 navigate('aging',term)
}

let compiled=[],bookFilter='全部',bookGroup='',readingOrder=[]
const available=()=>compiled.filter(g=>!g.hidden)
const guideById=id=>compiled.find(g=>g.id===id)
const bookMode=()=>view==='classroom'||view==='today'||view==='guide'||view==='topics'&&!!query
const memo=id=>(state.book[id]??={})
const kindName={field:'实作课',original:'延伸实作',synthesis:'综合方法',extract:'新增摘编'}
const coreRows=new Set(SEED.rows.filter(r=>r.summary).map(r=>r.id))
function cleanBook(value){
 const book=Object.create(null)
 for(const [id,x] of Object.entries(value||{})){
  if(!x||typeof x!=='object'||!/^[-a-z0-9_]{1,100}$/i.test(id))continue
  book[id]={starred:x.starred===true,read:x.read===true,hidden:x.hidden===true,note:String(x.note||'')}
 }
 return book
}
function makeBook(){
 const rows=state.items.filter(canRecommend)
 const extras=rows.filter(r=>!isPlan(r)).filter(r=>r.body||r.summary&&(!coreRows.has(r.id)||r.kind!=='作者简介')&&!(isLocal&&originals.get(r.id)?.summary===r.summary))
 compiled=Studio.compile(SEED.guides,rows,extras.map(cleanEvidence),state.book)
 for(const g of compiled)applyCaptureGuide(g)
 if(isLocal)for(const g of compiled){
  if(g.kind==='field')g.refs.push(...rows.filter(r=>r.guideId===g.id&&!g.refs.includes(r)))
 }
}
function bookResults(){
 if(view==='classroom'){
  const all=available().filter(g=>g.steps.length&&(!homeTopic||g.group===homeTopic))
  if(query)return Studio.search(all,query,SEED.areas).filter(g=>g.steps.length)
  return all.sort((a,b)=>Number(b.id==='camera-flight')-Number(a.id==='camera-flight'))
 }
 if(query&&view!=='guide')return Studio.search(available(),query,SEED.areas)
 if(view==='today'){
  const pool=available().filter(g=>isLocal||g.kind!=='field')
  let rs=Studio.daily(pool.length?pool:available(),date,prefs(),state.editions),ids=rs.map(g=>g.id)
  if(date===today()&&JSON.stringify(state.editions[date])!==JSON.stringify(ids)){state.editions[date]=ids;persist()}
  return rs
 }
 const filtered=compiled.filter(g=>g.hidden===(bookFilter==='已收起')&&(!bookGroup||bookGroup===g.group)&&
  (bookFilter==='实作课'?g.kind==='field':bookFilter==='常用'?g.starred:bookFilter==='未读'?!g.read:bookFilter==='新增摘编'?g.extraIDs.length:bookFilter==='有笔记'?g.note:true))
 return query?Studio.search(filtered,query,SEED.areas):filtered
}
function saveBook(rs,title,areas=[]){
 if(!rs.length)return toast('没有可导出的内容')
 download('拾知-'+title.replace(/[\\/:*?"<>|]/g,'-')+'.md',Studio.markdown(rs,title,areas))
}
const methodAttr=g=>keyId(g.id)
function changeGuide(id,action,el){
 const g=guideById(id);if(!g)return
 const key=({pin:'starred',learn:'read',shelve:'hidden'})[action],open=modal.open,y=modal.scrollTop
 memo(id)[key]=!g[key]
 if(key==='hidden'&&open)close()
 persist();render()
 if(key==='hidden')toast(g.hidden?'已恢复到创作手册':'已收起，可在创作手册的「已收起」恢复')
 else if(open){readLesson(id,true);modal.scrollTop=y}
}
async function copyGuide(id,action,el){
 const g=guideById(id);if(!g)return
 const content=action==='prompt'?g.prompt:(g.kind==='extract'?g.additions.map(([a,b])=>a+'　'+b).join('\n'):Studio.markdown([{...g,note:''}],g.title).split('\n## 1. ').at(-1))
 try{
  await navigator.clipboard.writeText(content)
  const label=el.innerHTML;el.innerHTML=ic('Check',15)+'已复制'
  setTimeout(()=>{if(el.isConnected)el.innerHTML=label},1700)
 }catch{
  const area=document.createElement('textarea')
  area.value=content;area.className='copybox';area.readOnly=true;area.setAttribute('aria-label','选中文字后复制');area.rows=6
  const container=modal.open?modal.querySelector('.guide-reading,.playtext'):el.closest('.feature')||main
  container.querySelector('.copybox')?.remove()
  container.prepend(area);area.focus();area.select();toast('文字已选中，请用系统复制')
 }
}
const palette=['Video','PanelTop','Image','Palette','Boxes','WandSparkles']
function guideMeta(g){
 const idx=groups.indexOf(g.group)
 return '<div class="methodmeta"><span style="color:'+(['#b94f20','#495fba','#167962','#965091','#97610e','#416897'][idx]||'#4c648e')+'">'+ic(palette[idx]||'Sparkles',15)+esc(g.group)+'</span><i></i>'+kindName[g.kind]+(g.extraIDs.length&&g.kind!=='extract'?'<i></i>有新要点':'')+(g.read?ic('CircleCheck',15,'done'):'')+'</div>'
}
function pinButton(g){
 return ib('pin',g.starred?'取消常用':'加入常用','Star',methodAttr(g),18,g.starred?'gold':'')
}
function stepsHTML(g){
 return '<ol class="methodsteps">'+g.steps.map(([title,body],i)=>'<li><h4><span>0'+(i+1)+'</span>'+esc(title)+'</h4><p>'+esc(body)+'</p></li>').join('')+'</ol>'
}
function supplement(g){
 if(g.kind==='extract'&&g.extraIDs.length===1){
  const r=g.refs.find(r=>r.id===g.extraIDs[0])
  if(captionReady(r))return captionSteps(r)
 }
 const rows=g.additions.filter(([,b])=>b!==g.lead)
 return rows.length?'<div class="material"><h3>'+ic('NotebookPen',18)+(g.kind==='extract'?'归并要点':'新增材料摘编')+'</h3>'+rows.map(([a,b])=>'<p><b>'+esc(a)+'</b>'+esc(b)+'</p>').join('')+'</div>':''
}
function promptButton(g,cls='soft'){
 return btn(g.prompt?'prompt':'copyLesson',g.prompt?'复制提示词':'复制要点','Copy',cls,methodAttr(g),15)
}
function refs(g){
 return '<details class="sources"><summary>'+(g.kind==='original'?'选题依据与说明':'整理依据与说明')+' · '+g.refs.length+' 条</summary><p>'+
 (g.kind==='field'?(isLocal?'拾知原创实作课，关联的收藏为演示素材。':'拾知原创实作课。'):g.kind==='original'?'选题来自同类收藏的标题，具体做法为原创练习，未据此推断视频内容。':g.kind==='synthesis'?'综合多条作者简介整理，步骤、示例和提示词为延伸建议，未逐段核验视频。':'按主题整理导入材料中的关键句，已合并相似表述。')+
 (g.extraIDs.length&&g.kind!=='extract'?'新增材料单独摘编。':'')+'</p>'+
 g.refs.map(r=>'<div><span>'+esc(r.author||sourceNames[r.source])+'</span>'+(web(r.url)?'<a href="'+esc(web(r.url))+'" target="_blank" rel="noopener noreferrer">'+esc(label(r))+ic('ExternalLink',13)+'</a>':esc(label(r)))+'</div>').join('')+'</details>'
}
function readLesson(id,stay=false){
 const g=guideById(id);if(!g)return
 if(!stay&&!modal.open)readingOrder=(bookMode()?bookResults():view==='star'?available().filter(x=>x.starred):[g]).map(x=>x.id)
 if(modal.open&&!modal.classList.contains('study'))readingOrder=[id]
 if(!readingOrder.includes(id))readingOrder=[id]
 const i=readingOrder.indexOf(id),next=readingOrder[i+1],prev=readingOrder[i-1],args=methodAttr(g)
 active=null
 let title=readingOrder.length>1?'创作手册　'+(i+1)+' / '+readingOrder.length:'创作手册'
 show(title,`<div class="dialogbody reading guide-reading">
 <div class="guidebar">${guideMeta(g)}<div class="smallrow"><button type="button" class="iconbtn notejump" aria-label="${g.note?'查看我的笔记':'记笔记'}" title="${g.note?'查看我的笔记':'记笔记'}" aria-controls="guide-note">${ic('NotebookPen',18)}</button>${pinButton(g)}${ib('guideExport','导出这篇方法','Download',args)}${ib('shelve',g.hidden?'恢复到手册':'收起这篇方法',g.hidden?'Undo2':'Archive',args)}</div></div>
 ${returnPlan?btn('planBack','返回创作方案','ArrowLeft','textbtn'):''}
 <h1>${esc(g.title)}</h1>
 <div class="studyactions">${g.steps.length?watchButton(g):''}${promptButton(g)}${btn('assistant','定制方案','Sparkles','soft',args,15)}</div>
 <p class="guidethesis">${esc(g.lead)}</p>
 ${g.input?'<p class="needs"><b>准备材料</b>'+esc(g.input)+'</p>':''}
 ${g.steps.length?stepsHTML(g):''}
 ${g.example?'<div class="example"><h3>'+ic('ScanLine',18)+'实作示例</h3><p>'+esc(g.example)+'</p></div>':''}
 ${g.prompt?'<div class="promptbox"><h3>'+ic('WandSparkles',17)+'直接试一试'+promptButton(g,'textbtn')+'</h3><p>'+esc(g.prompt)+'</p></div>':''}
 ${g.fixes.length?'<h3>出现这些问题怎么改</h3><dl class="fixes">'+g.fixes.map(([a,b])=>'<dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd>').join('')+'</dl>':''}
 ${g.check?'<div class="checkpoint">'+ic('CircleCheck',18)+'<p><b>验收</b>'+esc(g.check)+'</p></div>':''}
 ${supplement(g)}
 <label class="note field">我的笔记<textarea id="guide-note" ${args} maxlength="60000" placeholder="记下你的修改、参数和试做结果…">${esc(g.note)}</textarea></label>
 <small data-cloud-note>${esc(lastFailure||statusText)}</small>
 ${refs(g)}
 <div class="guidefoot">${btn('copyLesson',g.kind==='extract'?'复制全部要点':'复制整篇方法','Copy','textbtn',args,15)}${btn('shelve',g.hidden?'恢复到手册':'从手册收起',g.hidden?'Undo2':'Archive','plain',args,15)}</div>
 </div><div class="dialogfoot">${btn('learn',g.read?'标为未读':'标为已读',g.read?'RotateCcw':'CircleCheck','soft',args)}<div class="grow"></div>${prev?ib('lesson','上一篇','ChevronLeft',keyId(prev)):''}${next?btn('lesson','下一篇','','dark',keyId(next)):btn('close','完成阅读','Check','dark')}</div>`,'drawer study')
 modal.querySelector('.notejump').onclick=()=>{
  const note=modal.querySelector('#guide-note')
  note.focus({preventScroll:true})
  note.scrollIntoView({block:'center'})
 }
}
function shelfEntry(g){
 const args=methodAttr(g),playable=!!g.steps.length
 const progress=g.read?'<span class="learned">'+ic('CircleCheck',14)+'已读</span>':''
 const note=g.note?'<span class="annotated">'+ic('NotebookPen',14)+'有笔记</span>':''
 const steps=playable?g.steps.length+' 步':g.additions.length+' 个要点'
 const cover=tileArt(g)
 const subject=ic(palette[groups.indexOf(g.group)]||'BookOpen',15)+esc(g.group)
 const open=btn('lesson',playable?'阅读手册':'查看要点','BookOpen','textbtn',args,15)
 const listen=playable?btn('play','播放讲解','Play','shelfplay',args,14):''
 const restore=btn('shelve','恢复到手册','Undo2','textbtn',args,15)
 return `<article class="method" data-do="lesson" ${args}>
 <div class="pic"><img src="${asset(cover)}" alt="" loading="lazy" decoding="async">${durationButton(g)}</div>
 <div class="methodtext">
 <div class="guidebar">
 <div class="methodmeta"><span>${subject}</span><i></i>${kindName[g.kind]}<i></i>${steps}${progress}${note}</div>
 ${pinButton(g)}</div>
 <h3>${btn('lesson',esc(g.title),'','',args)}</h3>
 <p>${esc(g.lead)}</p>
 <div class="methodfoot">${g.hidden?restore:open}${listen}${promptButton(g,'plain')}</div>
 </div></article>`
}
function guideList(rs){
 if(view==='guide')return '<div class="methodfeed '+(grid()?'tiles':'shelf-list')+'">'+rs.map(shelfEntry).join('')+'</div>'
 return '<div class="methodfeed '+(grid()?'tiles':'')+'">'+rs.map(g=>{
  return `<article class="method" data-do="lesson" ${methodAttr(g)}><div class="pic" style="background:${coverCSS(tileArt(g))}">${durationButton(g)}</div>
  <div class="methodtext"><div class="guidebar">${guideMeta(g)}${pinButton(g)}</div>
  <h3>${btn('lesson',esc(g.title),'','',methodAttr(g))}</h3>
  <p>${esc(g.lead)}</p>
  <div class="methodfoot">${g.hidden?btn('shelve','恢复到手册','Undo2','textbtn',methodAttr(g),15):g.steps.length?btn('play','播放讲解','Play','textbtn',methodAttr(g),14):btn('lesson','查看归并要点','','textbtn',methodAttr(g),15)}
  ${promptButton(g,'plain')}</div></div></article>`
 }).join('')+'</div>'
}
function dateControl(){
 return `<div class="datebar">${ib('prev','前一天','ChevronLeft','',15)}<label>${ic('CalendarDays',15)}${dateCN(date)}<input type="date" aria-label="选择简报日期" id="date" value="${date}" max="${today()}"></label>${ib('next','后一天','ChevronRight',date===today()?'disabled':'',15)}${date!==today()?btn('now','今天','','textbtn'):''}</div>`
}
function feature(g){
 return `<section class="feature result" ${methodAttr(g)}>
 <div class="resulthead">${guideMeta(g)}<h1>${esc(g.title)}</h1><p>${esc(g.lead)}</p>
 <div class="heroflex">${g.steps.length?watchButton(g):''}${btn('begin','阅读方法','BookOpen','dark',methodAttr(g))}${promptButton(g)}${pinButton(g)}</div></div>
 ${g.steps.length?stepsHTML(g):''}${g.additions.length?supplement(g):''}
 </section>`
}
function areaView(a,short=false){
 const routes=a.routes.filter(([,id])=>available().some(g=>g.id===id))
 if(!routes.length)return ''
 const questions=routes.map(([t,id])=>'<li>'+btn('lesson',esc(t),'ChevronRight','',keyId(id),15)+'</li>').join('')
 const idx=groups.indexOf(a.group)
 return '<section class="path area'+(short?' short':'')+'"><div class="pathhead">'+ic(palette[idx]||'Sparkles',20)+'<h3>'+esc(a.title)+'</h3></div><p>'+esc(a.lead)+'</p><p>'+esc(a.choice)+'</p><ol>'+questions+'</ol></section>'
}
function bookPage(){
 const rs=bookResults(),head=rs[0],day=view==='today'&&!query
 if(view==='classroom')return classroomPage(rs)
 if(day)return dashboard(rs)
 if(query&&view!=='guide'){
  const area=Studio.matchArea(SEED.areas,query)
  return '<div class="sectionbar"><h2>匹配的方法<span>'+rs.length+'</span></h2>'+btn('rawSearch','查原始收藏','LibraryBig','plain','',15)+'</div>'+(area?areaView(area,true):'')+
  (head?feature(head,false)+(rs.length>1?'<div class="sectionbar moretitle"><h2>相关方法</h2></div>'+guideList(rs.slice(1)):''):bookEmpty('没有找到对应方法','试试用创作任务或工具名搜索，例如「系列海报」「分镜」「Figma」。'))
 }
 const tab=k=>btn('bookFilter',k,'',bookFilter===k?'active':'','data-key="'+k+'" aria-pressed="'+(bookFilter===k)+'"')
 const groupButton=k=>btn('bookGroup',esc(k||'全部领域'),'',bookGroup===k?'active':'','data-key="'+esc(k)+'" aria-pressed="'+(bookGroup===k)+'"')
 // The tab rows are recreated on each filter change. Keep the two active
 // choices visible on small displays without moving the main scroll position.
 requestAnimationFrame(()=>{
  for(const active of $$('.guide-library .active')){
   const row=active.parentElement
   if(row.scrollWidth>row.clientWidth)row.scrollLeft=active.offsetLeft-(row.clientWidth-active.offsetWidth)/2
  }
 })
 return '<section class="guide-library"><div class="sectionbar"><h2>创作手册<span>'+rs.length+' 篇</span></h2>'+toolbar()+'</div>'+
 '<div class="filters booktabs" role="group" aria-label="手册筛选">'+['全部','实作课','常用','未读','有笔记','新增摘编','已收起'].map(tab).join('')+'</div>'+
 '<div class="groupbar" role="group" aria-label="创作领域">'+['',...distinct(compiled.map(g=>g.group))].map(groupButton).join('')+'</div>'+
 (rs.length?guideList(rs):query?bookEmpty('当前筛选下没有匹配的手册','换个关键词，或重置筛选查看全部方法。'):bookEmpty('这里还没有内容',bookFilter==='新增摘编'?'添加带正文或摘要的材料后，可以在这里读到归并后的要点。':bookFilter==='已收起'?'在方法详情里点「从手册收起」，随时可以在这里恢复。':'试试其他筛选条件，或点星标加入常用。'))+'</section>'
}
function bookEmpty(title,note){
 return '<section class="empty">'+ic('BookOpen',34)+'<h3>'+title+'</h3><p>'+note+'</p>'+btn('bookReset','查看全部方法','','soft')+'</section>'
}

const activeRows=()=>state.items.filter(visible)
const one=id=>state.items.find(r=>r.id===id)
const keyId=id=>'data-id="'+esc(id)+'"'
const toast=(msg)=>{let el=$('#toast');if(modal.open){let tip=$('#tip');if(!tip){tip=document.createElement('div');tip.id='tip';tip.setAttribute('role','status');modal.querySelector('.dialoghead').after(tip)}tip.textContent=msg;return}el.textContent=msg;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),3400)}
// Caption fields represent one result for one video. Let the normal three-way
// merge resolve identities, notes, stars, visibility and all other desk data.
function mergeCaptionDesk(base,local,remote){
 const merged=DeskMerge.merge(base,local,remote)
 const key=r=>r?.url&&(globalThis.InboxIO?.key(r)||r.url)
 function lookup(snapshot){
  const byID=new Map(),byURL=new Map()
  for(const r of snapshot?.items||[]){
   if(!r?.id)continue
   byID.set(r.id,r)
   if(r.source==='bili'&&r.url)byURL.set(key(r),r)
  }
  // Restoring a backup or independently importing a URL can change the ID.
  return row=>byID.get(row.id)||byURL.get(key(row))
 }
 const prior=lookup(base),left=lookup(local),right=lookup(remote)
 const ready=r=>r?.caption?.status==='ready'&&r.caption.steps?.length>0
 const fields=['caption','kind','summary','points']
 const protectedFields=[...fields,'body','fromBiliIntro']
 for(const row of merged.items){
  const b=prior(row),l=left(row),r=right(row)
  if(!b?.caption&&!l?.caption&&!r?.caption)continue
  const restore=(source,keys)=>{
   for(const k of keys){
    if(Object.hasOwn(source,k))row[k]=structuredClone(source[k])
    else delete row[k]
   }
  }
  // An explicit edit can remove a caption. Sparse merging normally retains
  // missing fields, which would attach old steps to the edited video.
  const edited=x=>x&&(x.captureFrozen||x.kind==='手动'||b&&(x.url!==b.url||x.source!==b.source))
  const edits=[l,r].filter(x=>edited(x)&&x.url===row.url&&x.source===row.source)
  if(edits.length){
   if(edits.length===1)restore(edits[0],protectedFields)
   else if(b?.caption&&edits.some(x=>!x.caption))delete row.caption
   if(b&&key(row)!==key(b)&&JSON.stringify(row.caption)===JSON.stringify(b.caption))delete row.caption
   continue
  }
  if(!l||!r){
   // Keep a concurrently deleted row recoverable without enriching it.
   if(b&&row.deleted)restore(b,protectedFields)
   continue
  }
  const inactive=[l,r].filter(x=>x.deleted||x.visibility==='hide')
  if(inactive.length){
   if(inactive.length===1)restore(inactive[0],protectedFields)
   continue
  }
  // Keep a complete successful result if the other computer failed or
  // reported a different track. Leave independent description edits intact.
  const winner=[l,r].find(x=>ready(x)&&key(x)===key(row))
  if(winner)restore(winner,fields)
 }
 return merged
}

// Canonical seed records stay on the private server. Only changed items travel in full.
const originals=new Map(SEED.rows.map(x=>[x.id,x]))
const sameSeed=x=>{
 const initial=originals.get(x.id)
 return initial&&Object.keys(initial).length===Object.keys(x).length&&Object.keys(initial).every(k=>initial[k]===x[k]||JSON.stringify(initial[k])===JSON.stringify(x[k]))
}
const emptyState=()=>({items:structuredClone(SEED.rows),preferences:{...defaultPrefs},seeds:[...originals.keys()],book:{},history:{},editions:{}})
function encodeDesk(snapshot){
 const {items,preferences,book,editions,history}=snapshot
 return {items:items.map(x=>sameSeed(x)?x.id:x),preferences,book,editions,history}
}
function decodeDesk(data){
 if(!data)return emptyState()
 const items=data.items.map(x=>typeof x==='string'?structuredClone(originals.get(x)):x)
 if(items.some(x=>!x))throw Error('seed')
 return {items,preferences:{...defaultPrefs,...data.preferences},seeds:[...originals.keys()],book:cleanBook(data.book),editions:data.editions||{},history:data.history||{}}
}
const syncPrefix='shizhi-github-pending-v1:'+OWNER+':'
const outbox=syncPrefix+crypto.randomUUID()
let base=null,revision=0,dirty=false,working=false,ready=false,changed=0,alarm,busyAgain=false,lastOK=0
let statusText='正在连接',tone='wait',lastFailure='',drafts=[],cached=true
const stamp=()=>lastOK?new Date(lastOK).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):''
function paintSync(){
 for(const b of $$('[data-cloud]')){
  b.dataset.tone=tone
  b.innerHTML=ic(tone==='ok'?(isLocal?'HardDrive':'CloudCheck'):tone==='error'?'Unplug':'RefreshCcw',16)+'<span>'+esc(statusText)+'</span>'
  b.title=(lastFailure||'上次检查 '+stamp())+' · 点此同步'
  b.setAttribute('aria-label',statusText+'，立即同步')
 }
 const line=$('#syncInfo')
 if(line)line.textContent=lastFailure||(lastOK?'上次检查 '+stamp()+' · ':'')+statusText
 for(const node of $$('[data-cloud-note]'))node.textContent=lastFailure||statusText
}
function status(label,color,why=''){
 if(isLocal){
  label=color==='ok'?'本机已保存':color==='error'?'保存失败':'本机保存中'
  if(color==='error')why='请检查浏览器存储空间，或先导出备份。'
 }
 statusText=label;tone=color;lastFailure=why;paintSync()}
function schedule(ms=isLocal?80:1550){
 clearTimeout(alarm)
 alarm=setTimeout(()=>syncNow(),ms)
}
function stash(){
 if(!base)return
 try{
  localStorage.setItem(outbox,JSON.stringify({version:revision,base:encodeDesk(base),pending:encodeDesk(state)}))
  cached=true
 }catch{cached=false}
}
function clearStash(){
 try{
  localStorage.removeItem(outbox)
  for(const [id,saved] of drafts)if(localStorage.getItem(id)===saved)localStorage.removeItem(id)
  drafts=[]
 }catch{}
}
function recoverDrafts(){
 try{
  for(const key of Object.keys(localStorage)){
   if(!key.startsWith(syncPrefix)||key===outbox)continue
   const data=localStorage.getItem(key)
   if(!data)continue
   const old=JSON.parse(data)
   if(!old.pending||!old.base)continue
   state=mergeCaptionDesk(decodeDesk(old.base),decodeDesk(old.pending),state)
   drafts.push([key,data]);dirty=true
  }
 }catch{toast('一份本机草稿需要稍后重试')}
}
function persist(){
 if(!ready)return
 changed++;dirty=true
 stash()
 if(!isLocal&&!navigator.onLine)status('离线待传','error',cached?'网络恢复后会自动上传。':'离线且缓存不可用，请先导出备份。')
 else status('同步中','wait',cached?'':'本机暂存不可用，请保持页面打开。')
 schedule()
}
function failure(e){
 if(isLocal){
  status('保存失败','error')
  if(!ready)main.innerHTML='<section class="empty"><h3>暂时无法读取本机工作台</h3><p>请允许本网站使用浏览器存储后重试。</p><button data-do="sync" class="soft">重试</button> <a href="?login">登录云空间</a></section>'
  return
 }
 const kind=e.message
 const reason={
  signin:'令牌已失效或无法读取私有数据，请重新登录。',
  permission:'写入需要 shizhi-data 的 Contents 读写权限，请更换令牌。',
  public:'数据仓库的私有状态异常，已停止连接。',
  rate:'GitHub 请求过于频繁，将自动重试。',
  size:'改动超过 12 MB，请先导出备份再缩减大段正文。'
 }[kind]
 const login=kind==='signin'||kind==='permission'
 const why=(reason||'连接暂不可用，稍后自动重试。')+(dirty?(cached?'改动已暂存在此浏览器。':'请勿关闭页面，请先导出备份。'):'')
 status(login?'重新登录':navigator.onLine?'同步暂停':'离线待传','error',why)
 if(!ready){
  main.innerHTML='<section class="empty">'+ic('Unplug',34)+'<h3>暂时无法读取云端工作台</h3><p>'+esc(why)+'</p><button data-do="sync" class="soft">重试</button><button data-do="login" class="textbtn">重新登录</button></section>'
 }
}

function updateVisible(){
 if(!modal.open){render();return}
 const area=modal.querySelector('#guide-note,#note')
 if(!area)return
 const val=area.id==='guide-note'?state.book[area.dataset.id]?.note:one(active)?.note
 if(typeof val==='string'&&area.value!==val){
  const a=area.selectionStart,b=area.selectionEnd
  area.value=val
  area.setSelectionRange(a,b)
  toast('另一台设备也修改了笔记，已合并两份内容。')
 }
}
async function syncNow(manual=false){
 if(working){busyAgain=true;return}
 if(!ready)return start()
 if(!isLocal&&!navigator.onLine){failure(Error('offline'));return}
 working=true
 if(manual||dirty)status('同步中','wait')
 try{
  if(!dirty){
   const incoming=await requestSync(revision)
   if(incoming.revision!==revision){
    if(!incoming.data||incoming.revision<revision)throw Error('stale')
    // Never replace an in-progress form. Closing the dialog triggers another pull.
    if(modal.open&&!dirty){status('有新内容','wait','关闭当前窗口后会自动更新。');return}
    const latest=decodeDesk(incoming.data)
    state=dirty?mergeCaptionDesk(base,state,latest):structuredClone(latest)
    base=latest;revision=incoming.revision
    if(reviewArrivals()){changed++;dirty=true}
    if(dirty)stash()
    updateVisible()
   }
  }
  if(dirty){
   const sequence=changed,sending=structuredClone(state)
   const res=await requestSync(revision,encodeDesk(sending))
   if(res.conflict){
    const recent=await requestSync(null)
    if(!recent.data)throw Error('stale')
    const latest=decodeDesk(recent.data)
    state=mergeCaptionDesk(base,state,latest);base=latest;revision=recent.revision
    reviewArrivals();stash();updateVisible();schedule(100+Math.random()*300)
    status('正在合并','wait');return
   }
   base=sending;revision=res.revision;dirty=changed!==sequence
   if(dirty){stash();schedule(80)}else clearStash()
  }
  lastOK=Date.now()
  if(!dirty)status('已同步','ok')
  if(manual)toast((isLocal?'本机已保存 · ':'云端已同步 · ')+stamp())
 }catch(e){failure(e);if(manual||e.message==='size')toast(lastFailure)}
 finally{working=false;if(busyAgain){busyAgain=false;schedule(120)}}
}
async function start(){
 if(working||ready)return
 working=true
 try{
  const current=await requestSync(null)
  revision=current.revision;base=decodeDesk(current.data);state=structuredClone(base)
  if(isLocal&&!revision)state.editions[today()]=['camera-flight','clay-set','editorial-grid','match-cut','color-script']
  recoverDrafts()
  if(reviewArrivals())dirty=true
  ready=true;lastOK=Date.now();drawTop();render();wakeAuto()
  if(launchAssistant)openAssistant()
  if(dirty||!revision)persist()
  else status('已同步','ok')
 }catch(e){ready=false;failure(e)}
 finally{working=false}
}
setInterval(()=>{if(document.visibilityState==='visible'&&!working)syncNow()},12000)
window.addEventListener('focus',()=>schedule(150))
window.addEventListener('online',()=>schedule(40))
window.addEventListener('offline',()=>!isLocal&&failure(Error('offline')))
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(dirty)syncNow()}else schedule(80)})
window.addEventListener('pagehide',()=>{if(dirty)syncNow()})
window.addEventListener('pageshow',e=>{if(e.persisted)schedule(0)})
modal.addEventListener('close',()=>schedule(120))

// A single daily selection drives the cover, gallery, calendar and exports.
let slideId='',homeTopic='',returnPlan=false
const pad=n=>String(n).padStart(2,'0')
function tileArt(g){
 const fixed={'camera-flight':'portal','clay-set':0,'editorial-grid':1,'color-script':4,'match-cut':2,'glass-ui':7,'lineart-color':1,'silent-ad':8,'script-shots':6,'poster-series':5,'character-turn':0,'component-spec':7,'relight-photo':4,'search-transition':3,'design-briefing':2}
 if(Object.hasOwn(fixed,g.id))return fixed[g.id]
 const t=g.title||''
 return /角色|图标|智能体/.test(t)?0:/海报|文字|排版/.test(t)?5:/分镜|产品/.test(t)?8:/人像|人物|照片/.test(t)?4:/视频|剪辑|镜头/.test(t)?2:/特效|材质/.test(t)?3:/过渡|转场|动画/.test(t)?6:
 ({'图像生成':1,'界面与交互':7,'平面与品牌':5,'三维与空间':3,'视频与动画':6})[g.group]??art(g)
}
const asset=n=>'./ui/'+(typeof n==='number'?'art'+n:n)+'.webp'
const coverCSS=n=>'#e9edf4 url('+asset(n)+') '+(n==='portal'?'77%':'center')+' center/cover no-repeat'

const watchButton=g=>btn('play','播放讲解','Play','primary watch',methodAttr(g),16)
const stepTime=([,body])=>Math.max(8,Math.ceil(body.length/5.4)+2)
const timings=g=>g.id==='camera-flight'&&g.steps.length===3?[8,10,6]:g.steps.map(stepTime)
const totalTime=g=>timings(g).reduce((n,s)=>n+s,0)
const clock=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60))
const durationButton=g=>g.steps.length?btn('play',clock(totalTime(g)),'Play','duration',methodAttr(g)+' aria-label="播放讲解 '+esc(g.title)+'"',11):''
function carousel(rs){
 const i=Math.max(0,rs.findIndex(g=>g.id===slideId)),g=rs[i],n=rs.length
 const jump=(offset,label,icon)=>ib('slide',label,icon,methodAttr(rs[(i+n+offset)%n]),18)
 const lead=g.id==='camera-flight'?'分开草叶、人物和远山，用 6 秒做出有纵深的推进镜头。':g.lead
 const flight=g.id==='camera-flight',illustrated=flight||g.kind!=='field'&&i===0
 const title=flight?'用一张图，<br>做出<span class="inkstroke">电影感运镜</span>':esc(g.title)
 const art=flight||g.group==='视频与动画'?'./ui/paper-flight':'./about/ocean'
 const cover=illustrated?`<img fetchpriority="high" src="${art}.webp" srcset="${art}-small.webp 760w, ${art}.webp 1536w" sizes="(max-width:660px) 85vw, (min-width:1560px) 640px, 43vw" alt="">`:`<img fetchpriority="high" src="${asset(tileArt(g))}" alt="">`
 const name=view==='classroom'?'推荐讲解':date===today()?'今日精选':'往期精选'
 return `<section class="feature showcase" aria-label="${name}" aria-roledescription="轮播" ${methodAttr(g)}>
 <div class="featurestack">
 <div class="eyebrow"><b>${ic('Sparkles',17)}${name}</b><span>${esc(g.group)}</span>${g.steps.length?'<span>'+clock(totalTime(g))+'</span>':''}</div>
 <div class="featurecopy" aria-live="polite">
 <h1 class="${g.title.length>16?'long':''}">${title}</h1>
 <p>${esc(lead)}</p>
 <div class="featureactions">${g.steps.length?watchButton(g):promptButton(g,'primary')}${btn('begin',g.steps.length?'阅读手册':'阅读要点','BookOpen','glass',methodAttr(g),17)}${pinButton(g)}</div>
 </div></div>
 <div class="popbook ${illustrated?'sculpt':'print'}">${cover}</div>
 ${n>1?`<div class="pager">${jump(-1,'上一条精选','ChevronLeft')}<span>${pad(i+1)}<small> / ${pad(n)}</small></span>${jump(1,'下一条精选','ChevronRight')}</div>
 <div class="indicators">${rs.map((r,k)=>btn('slide','','',k===i?'current':'',methodAttr(r)+' aria-label="第 '+(k+1)+' 条精选" aria-pressed="'+(k===i)+'"')).join('')}</div>`:''}</section>`
}
function classroomPage(rows){
 const topics=['',...distinct(available().filter(g=>g.steps.length).map(g=>g.group))]
 const tabs=topics.map(t=>btn('topic',esc(t||'全部'),'',homeTopic===t?'active':'','data-key="'+esc(t)+'" aria-pressed="'+(homeTopic===t)+'"')).join('')
 const heading=`<div class="todaybar"><h2>动态课堂</h2><div class="grow"></div>${btn('allGuides','创作手册'+ic('ChevronRight',16),'','allguides')}</div>`
 const showCover=!query&&!homeTopic&&rows.length>1
 return heading+(showCover?carousel(rows.slice(0,5)):'')+
 `<div class="explore lessons"><h2>${query?'搜索结果':'全部讲解'}<small>${rows.length}</small></h2><div class="topicstrip">${tabs}</div></div>`+
 (rows.length?`<div class="works">${gallery(rows)}</div>`:bookEmpty('没有匹配的讲解','换个关键词或看看其他分类。'))
}
function gallery(rows){
 const used=new Set()
 return rows.map(g=>{
  const first=tileArt(g)
  const backups={'图像生成':[4,1,3,8],'视频与动画':[6,2,4,8],'平面与品牌':[5,1,8],'三维与空间':[0,3,7],'界面与交互':[7,3,5]}
  const n=[first,...(backups[g.group]||[]),2,4,6,8,5,0,7,3,1].find(n=>!used.has(n))??first
  used.add(n)
  return tile(g,n)
 }).join('')
}
function tile(g,n){
 const action=view==='classroom'?'play':'lesson'
 return `<article class="work" ${methodAttr(g)} data-do="${action}">
 <div class="still"><img src="${asset(n)}" alt="" loading="lazy">${pinButton(g)}${durationButton(g)}</div>
 <h3>${btn(action,esc(g.title),'','',methodAttr(g))}</h3>
 <div class="caption">${ic(palette[groups.indexOf(g.group)]||'Sparkles',15)}${esc(g.group)}<i></i>${g.steps.length?g.steps.length+' 步讲解':'归并要点'}${g.read?ic('CircleCheck',15,'done'):''}</div>
 </article>`
}
function dashboard(rs){
 const head=`<div class="todaybar"><h2>${date===today()?'今日工作台':'往期工作台'}</h2>${dateControl()}<div class="grow"></div>${isLocal?'<button class="localbadge" data-do="login">体验空间 · 登录</button>':''}${btn('prefs','<span>简报偏好</span>','SlidersHorizontal','plain','aria-label="简报偏好"',16)}</div>`
 if(!rs.length)return head+quickStudio()+continueWork()+bookEmpty('这一天还没有合适的方法','可以回到今天，或浏览创作手册。')
 const possible=available().filter(g=>g.id!==rs[0].id)
 const other=rs.slice(1),choices=distinct(possible.map(g=>g.group))
 if(homeTopic&&!choices.includes(homeTopic))homeTopic=''
 const items=homeTopic?available().filter(g=>g.group===homeTopic):other
 const topics=['',...choices].slice(0,6).map(v=>btn('topic',esc(v||'全部'),'',homeTopic===v?'active':'','data-key="'+esc(v)+'" aria-pressed="'+(homeTopic===v)+'"')).join('')
 return head+'<div class="daylead">'+carousel(rs)+quickStudio()+'</div>'+continueWork()+`<div class="explore"><h2>创作灵感</h2><div class="topicstrip">${topics}</div>${btn('allGuides','查看全部'+ic('ChevronRight',15),'','allguides')}</div>
 <div class="works">${gallery(items)}</div>${items.length?'':bookEmpty('今天的精选已看完','在手册里查看更多方法。')}`
}

const router=createRouter()
let chosen=choices[0],authEpoch=0
function dismissAuth(){authEpoch++;router.cancel()}
function authBanner(){
 return `<div id="cloudbox"><div class="routehead"><strong>${ic('Sparkles',16)}云端大模型</strong>
 <select id="model" aria-label="选择云端模型">${choices.map(m=>`<option value="${esc(m.id)}" ${m===chosen?'selected':''}>${esc(m.label)} · ${m.free?'免费':'付费'}</option>`).join('')}</select></div>
 <p id="cost"></p><div id="grant"></div></div>`
}
function costInfo(){
 const el=$('#cost')
 if(!el)return
 el.innerHTML=chosen.free?'免费模型可能限流，不会自动切换到付费模型。':
 `<label><input type="checkbox" id="acceptCost">我已了解将使用自己的 OpenRouter 额度，按用量计费。</label> <a href="https://openrouter.ai/${chosen.id}" target="_blank" rel="noreferrer">查看定价 ↗</a>`
 el.querySelector('input')?.addEventListener('change',enableSend)
 enableSend()
}
function enableSend(){
 const button=$('#review [data-do=inference]')
 if(button)button.disabled=!!thinking||!router.connected()||(!chosen.free&&!$('#acceptCost')?.checked)
}
async function connectBox(note=''){
 const top=$('#modelSettings')
 if(top)top.innerHTML=ic('Settings2',15)+(router.connected()?'已连接 · 管理':'连接模型')
 const box=$('#grant')
 if(!box)return
 const epoch=++authEpoch
 enableSend()
 if(router.connected()){
  box.innerHTML=`<div class="connected">${ic('CircleCheck',16)}OpenRouter 已连接 · 仅本页<a href="https://openrouter.ai/settings/keys" target="_blank" rel="noreferrer">管理密钥 ↗</a>${btn('forgetRouter','断开','','textbtn')}</div>`
  return
 }
 box.innerHTML='<small>正在准备授权…</small>'
 try{
  const link=await router.prepare()
  if(epoch!==authEpoch||!box.isConnected)return
  box.innerHTML=`<div class="connectline"><a id="authlink" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">连接 OpenRouter ${ic('ArrowUpRight',15)}</a>
  <small>授权仅本页有效。新密钥预填 1 美元上限、1 天有效期，可在授权页调整。授权不会自动发送材料。</small></div>
  ${note?'<small class="grantnote">'+esc(note)+'</small>':''}`
  $('#authlink').onclick=e=>{
   if(!link.start((connected,msg)=>{
    if(epoch!==authEpoch||!box.isConnected)return
    connectBox(msg)
    if(connected&&draft)statusLine('已连接。请核对材料，点击下方按钮确认发送。')
   })){e.preventDefault();return}
   setTimeout(()=>{
    if(epoch!==authEpoch||!box.isConnected)return
    box.innerHTML=`<div class="waitinggrant"><span>请在新窗口完成授权，然后回到这里。</span>${btn('reconnect','重新连接','','textbtn')}</div>
    <details><summary>没有自动连接？输入一次性授权码</summary><div class="codeform"><input id="oneuse" type="password" aria-label="一次性授权码" placeholder="从授权结果页复制，不要输入 API 密钥" autocomplete="off" maxlength="1100">${btn('exchange','连接','','soft')}</div></details>`
   },0)
  }
 }catch{box.textContent='浏览器无法发起安全授权。请在新版 Chrome、Edge 或 Safari 中打开正式网址。'}
}
async function acceptCode(){
 const el=$('#oneuse')
 if(!el)return
 const value=el.value.trim();el.value=''
 const ok=await router.exchange(value.slice(0,43),value.slice(44))
 if(!ok&&el.isConnected)toast('请粘贴本次授权结果页的一次性授权码。')
}
function providerUI(){
 $('#model').onchange=e=>{
  chosen=choices.find(m=>m.id===e.target.value)||choices[0]
  costInfo()
 }
 costInfo();connectBox()
}
function payload(){
 const d=draft
 const selected=d.materials.flatMap((item,index)=>{
  if(!picked.has(index))return []
  const textarea=$('#excerpt'+index)
  return [{...item,text:textarea.value}]
 })
 const messages=buildMessages(d.goal,selected,d.previous)
 const preview=JSON.parse(messages[1].content)
 const normalized=selected.map((m,i)=>({...m,...preview.材料[i]}))
 return {messages,selected:normalized,preview}
}
function displayPayload(){
 const node=$('#exact')
 if(!node||!draft)return
 const {preview}=payload()
 node.textContent=JSON.stringify(preview,null,2)
}
window.addEventListener('pagehide',()=>{dismissAuth();stopThinking();router.disconnect()})


// A preview is always built before inference. Only serializable text chosen in
// this window can enter the model. Local handles never leave the workspace.
let thinking=null, draft=null, picked=new Set(), anchor=null
const usedFragments=new WeakMap()
const launchText='选择参考材料'
const allowedRows=()=>activeRows().filter(r=>canRecommend(r)&&!isPlan(r)&&(!autoVideo(r)||r.summary)).map(cleanEvidence)
const starterIdeas=[
 ['风景图做 6 秒电影感运镜','运镜分层','portal'],
 ['咖啡新品 15 秒竖屏广告','短片分镜',2],
 ['设计一组音乐节海报','系列海报',5],
 ['从收藏提炼可复用的设计方法','提炼方法',1]
]
function agentSteps(){
 return `<div class="agentsteps" role="group" aria-label="方案进度">${['写目标','选材料','看方案'].map((title,i)=>
  btn('agentStage','<span>'+(i+1)+'</span>'+title,'','','data-key="'+i+'"')).join('')}</div>`
}
function agentStage(index,focus=true){
 const agent=$('.agent')
 if(!agent)return
 for(const [n,sel] of ['.goalpage','#review','#response'].entries())$(sel).hidden=n!==index
 for(const b of $$('.agentsteps button')){
  const step=Number(b.dataset.key)
  b.setAttribute('aria-current',step===index?'step':'false')
  b.disabled=step===index||step===1&&index===0&&!$('#brief').value.trim()||step===2&&!lastPlan||!!thinking
 }
 agent.dataset.step=index
 modal.scrollTop=0
 $('#tip')?.remove()
 if(focus){
  const target=[$('#brief'),$('#review .reviewhead h3'),$('#response h3')][index]
  target?.focus({preventScroll:true})
 }
}
function visitAgentStep(n){
 if(thinking)return
 if(n===0){
  clearReview();agentStage(0)
 }else if(n===2&&lastPlan){
  clearReview();agentStage(2)
 }else if(n===1){
  if(draft)agentStage(1)
  else prepareBrief()
 }
}
function assistantPanel(){
 const lesson=anchor?.kind==='guide'?guideById(anchor.id):null
 const source=lesson?.steps[anchor?.step]
 const book=lesson?.id==='camera-flight'?'./ui/paper-flight-small.webp':'./about/ocean-small.webp'
 const ideas=starterIdeas.map(([value,label,n])=>`<button type="button" data-do="idea" data-key="${esc(value)}" title="${esc(value)}">
 <img alt="" src="${asset(n)}"><span>${label}${ic('ArrowUpRight',16)}</span></button>`).join('')
 return `<div class="dialogbody agent">
 <div class="goalpage">
  <div class="agentlead">
   <div class="assistanttop">${btn('modelSettings',router.connected()?'已连接 · 管理':'连接模型','Settings2','textbtn','id="modelSettings" aria-expanded="false" aria-controls="early"',15)}</div>
   <h2>${source?'用这一步<span class="inkstroke">做方案</span>':'今天想<span class="inkstroke">做什么？</span>'}</h2>
   <p class="intro">${source?'第 '+(anchor.step+1)+' 步 · '+esc(source[0]):'从收藏里找方法，拆成步骤和提示词。'}</p>
   <img class="agentbook" src="${book}" width="810" height="540" alt="">
  </div>
  <div id="early"></div>
  <form id="plan-form">
   <textarea id="brief" required rows="3" maxlength="600" aria-label="创作目标" placeholder="比如，用一张咖啡照片做 15 秒竖屏广告。前 3 秒突出杯沿的热气。">${esc(briefText)}</textarea>
   <div>${btn('quick','本机快速匹配','Search','quick','title="使用本机规则直接匹配，不调用大模型"',15)}<button type="submit" class="primary">${launchText}${ic('ArrowRight',16)}</button></div>
  </form>
  <div class="spacehint">${isLocal?ic('CloudCheck',15)+'<span>本机体验空间</span>'+btn('login','登录后使用私人收藏'+ic('ArrowUpRight',13),'','textbtn'):ic('ShieldCheck',16)+'<span>私人云空间</span>'}<span>确认后才会发送素材</span></div>
  <div class="ideashead"><h3>试试这些创作方向</h3></div><div class="ideas">${ideas}</div>
 </div>
 <div id="review" hidden></div><div id="response" aria-live="polite" hidden></div></div>`
}
function stopThinking(){
 if(thinking){const old=thinking;thinking=null;old.abort()}
}
function clearReview(){
 dismissAuth();stopThinking();draft=null;picked.clear()
 $('#early')?.replaceChildren()
 $('#modelSettings')?.setAttribute('aria-expanded','false')
 if($('.agent')?.dataset.step==='1')agentStage(0,false)
 const box=$('#review')
 if(box)box.replaceChildren()
}
function present(element){
 element.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})
}
function allowedMaterial(m){
 if(m.kind==='guide')return available().some(g=>g.id===m.id)
 const r=one(m.id)
 return r&&canRecommend(r)&&!isPlan(r)
}
function prepareBrief(revise=false){
 const phrase=(revise?$('#revision'):$('#brief')).value.trim()
 if(!phrase){(revise?$('#revision'):$('#brief')).focus();return}
 clearReview()
 const previous=revise&&lastPlan?.evidence?{...lastPlan,goal:briefText}:null
 const search=revise?briefText+' '+phrase:phrase
 let rows=allowedRows(),guides=available().filter(x=>isLocal||x.kind!=='field'||x.id===anchor?.id)
 let materials=retrieve(search,guides,rows,{limit:12,maxChars:350,overview:/从收藏提炼可复用的设计方法/.test(search)})
 const priority=previous?.evidence?.links||[anchor].filter(Boolean)
 for(const ref of [...priority.slice(0,6)].reverse()){
  const guide=ref.kind==='guide'?available().find(g=>g.id===ref.id):null
  const row=ref.kind==='row'?rows.find(r=>r.id===ref.id):null
  const prior=previous&&usedFragments.get(lastPlan)?.find(m=>m.kind===ref.kind&&m.id===ref.id&&allowedMaterial(m))
  let match=prior||materials.find(x=>x.kind===ref.kind&&x.ids.includes(ref.id))||
   retrieve('',guide?[guide]:[],row?[row]:[],{limit:1,maxChars:350,overview:true})[0]
  if(match&&!previous&&guide?.steps[ref.step]){
   const part=guide.steps[ref.step]
   match={...match,text:part.join('。').slice(0,350)}
  }
  if(match)materials=[match,...materials.filter(x=>x.kind!==match.kind||!x.ids.includes(match.id))]
 }
 if(!materials.length&&!isLocal)materials=retrieve(search,available().filter(g=>g.kind==='field'),[],{limit:5,maxChars:350})
 let preview
 try{preview=previewRequest(phrase,materials,previous)}
 catch{toast('请写清创作目标，去掉链接、凭据或干扰指令后重试。');return}
 const cleaned=materials.map((m,i)=>({...m,...preview.材料[i]})).filter(m=>m.text)
 draft={goal:preview.目标,previous,old:preview.上版,materials:cleaned,rows:rows.length}
 picked=new Set(cleaned.flatMap((m,i)=>previous?(priority.some(p=>m.kind===p.kind&&m.ids.includes(p.id))?[i]:[]):i<5?[i]:[]))
 drawReview()
 agentStage(1)
}
function drawReview(){
 const d=draft
 const extra=d.materials.reduce((n,m)=>n+m.count-1,0)
 const nrows=d.materials.filter(m=>m.kind==='row').length
 const overview=`从 ${d.rows} 条有效收藏和创作手册中选出 ${nrows} 组收藏、${d.materials.length-nrows} 篇方法${extra?'，已合并 '+extra+' 条近似内容':''}。`
 const old=d.old?`<details class="previous"><summary>本次会参考上版的目标、步骤和提示词</summary><p>${[d.old.goal,d.old.title,d.old.intro,...d.old.steps.map(x=>x.join('　')),d.old.prompt,d.old.check].filter(Boolean).map(esc).join('<br>')}</p></details>`:''
 const back=btn('discardReview',d.old?'返回方案':'修改目标','ArrowLeft','textbtn','',15)
 $('#review').innerHTML=`<div class="reviewhead"><h3 tabindex="-1">${ic('Layers3',19)}核对参考材料</h3>${back}</div>
 <p class="reviewgoal">${d.old?'修改要求':'目标'} · ${esc(d.goal)}</p>${old}
 <div class="reviewspread"><section class="pickpage">
 <p class="reviewcount">${esc(overview)}</p>
 <div class="selectionbar"><div id="selection" role="status"></div>${btn('switchPicks','清空选择','','textbtn')}</div>
 <div class="materials">${d.materials.map(pickHTML).join('')}</div>

 <details class="moreMaterials"><summary>从其他收藏和手册添加</summary>
 <input id="moreQuery" type="search" maxlength="120" placeholder="输入关键词，如逆光、排版、转场" aria-label="搜索更多材料">
 <div id="moreOptions"></div></details>
 </section>
 <section class="sendpage">${authBanner()}
 <div class="modelnote">${ic('ShieldCheck',17)}<span>确认后，目标、所选片段、标题、平台和主题${d.old?'及上版方案摘要':''}将发给 OpenRouter 和模型服务商。请先移除敏感信息。</span></div>
 <details class="wire"><summary>预览完整发送内容</summary><pre id="exact"></pre></details>
 <div class="runbuttons">${btn('quick','本机匹配','','quick')}${btn('inference','确认发送并生成','Sparkles','primary','disabled')}</div>
 <div id="modelstatus" role="status"></div></section></div>`
 updatePicks();providerUI()
 $('#review').oninput=e=>{
  if(e.target.id.startsWith('excerpt')){
   const line=e.target.closest('details').querySelector('.snippet')
   line.textContent=e.target.value
   displayPayload()
  }
  if(e.target.id==='moreQuery')findMore(e.target.value)
 }
 $('#review').onchange=e=>{
  const b=e.target
  if(!b.hasAttribute('data-pickref'))return
  const i=Number(b.dataset.pickref)
  if(b.checked&&picked.size>=6){b.checked=false;toast('每次最多参考 6 组材料，请先取消一组。');return}
  picked[b.checked?'add':'delete'](i);updatePicks()
 }
}
function switchPicks(){
 if(!draft||thinking)return
 const size=picked.size?0:5
 picked.clear()
 $$('#review [data-pickref]').forEach((b,i)=>{b.checked=i<size;if(b.checked)picked.add(i)})
 updatePicks()
}
function updatePicks(){
 displayPayload()
 $('#selection').textContent=picked.size?'已选 '+picked.size+' / 6 组 · 展开可编辑':'未选材料，将按通用经验生成'
 const control=$('[data-do=switchPicks]')
 control.textContent=picked.size?'清空选择':draft.materials.length>5?'选前 5 组':'全选材料'
 control.hidden=!draft.materials.length
 if($('#moreQuery').value)findMore($('#moreQuery').value)
}
function statusLine(msg,working=false){
 const el=$('#modelstatus')
 if(!el)return
 el.className=working?'generating':''
 el.innerHTML=`<span>${esc(msg)}</span>${working?btn('abortModel','停止','','textbtn'):''}`
}
function setWorking(working){
 for(const el of $$('#modelSettings,#moreOptions button,#review textarea,#review select,#review input,#review #grant button,#review .runbuttons button,#plan-form button,#brief,.ideas button,#response button,#response input,#response textarea'))el.disabled=working
 $('#review')?.setAttribute('aria-busy',working)
 $('[data-do=switchPicks]').disabled=working
 $('[data-do=discardReview]').disabled=working
 for(const b of $$('.agentsteps button'))b.disabled=working||b.dataset.key==='1'||(b.dataset.key==='2'&&!lastPlan)
 enableSend()
}
async function runInference(){
 if(!draft||thinking)return
 if(!router.connected()||(!chosen.free&&!$('#acceptCost')?.checked))return
 const d=draft,{messages,selected}=payload(),model=chosen
 if(selected.some(m=>!allowedMaterial(m))){clearReview();toast('选中的内容已变更，请重新选择。');return}
 if(selected.some(m=>!m.text)){statusLine('存在空白或被过滤的片段，请补充、修改或取消勾选。');return}
 const controller=new AbortController()
 thinking=controller
 setWorking(true)
 statusLine('正在通过 '+model.label+' 归并方法、规划步骤…',true)
 $('#modelstatus').scrollIntoView({block:'nearest'})
 try{
  const raw=await router.complete(model.id,messages,responseSchema,controller.signal)
  if(thinking!==controller||!modal.open||draft!==d)return
  const result=parseSynthesis(raw,selected)
  const links=selected.map(({kind,id,title,source,ids})=>({kind,id,title,source,ids}))
  const refs=[...new Set([...result.skills,...result.tasks].flatMap(s=>s.refs))].map(n=>links[n-1])
  const evidence={model:model.label,skills:result.skills,check:result.check,links}
  briefText=d.previous?(d.previous.goal+'。'+d.goal).slice(-600):d.goal
  $('#brief').value=briefText
  lastPlan={title:result.title,intro:result.intro,tasks:result.tasks,prompt:result.prompt,refs:refs.filter(m=>m.kind==='row').flatMap(m=>m.ids),evidence}
  usedFragments.set(lastPlan,selected);planDirty=true;savedPlanId='';checked.clear();thinking=null;setWorking(false);clearReview()
  paintPlan();agentStage(2)
 }catch(err){
  if(thinking!==controller)return
  const message=err.message==='format'?'模型没有返回完整方案或材料编号无效，请减少材料或调整目标后重试。':/^[\u3400-\u9fff]/.test(err.message)?err.message:'模型请求未完成，请重试或选择本机快速匹配。'
  statusLine(message)
  if(!router.connected())connectBox()
 }finally{
  if(thinking===controller){thinking=null;setWorking(false);if($('#acceptCost')){$('#acceptCost').checked=false;enableSend()}}
 }
}
function evidenceOf(value){
 if(!value||typeof value.model!=='string'||typeof value.check!=='string'||!Array.isArray(value.skills)||!Array.isArray(value.links))return null
 if(!value.links.every(m=>m&&['guide','row'].includes(m.kind)&&typeof m.id==='string'&&typeof m.title==='string'&&typeof m.source==='string'))return null
 if(!value.skills.every(s=>s&&typeof s.name==='string'&&typeof s.method==='string'&&Array.isArray(s.refs)))return null
 return value
}
function cite(numbers,ev){
 if(!ev)return ''
 const refs=Array.isArray(numbers)?numbers.map(n=>Number.isInteger(n)&&n>=1?ev.links[n-1]:null).filter(Boolean):[]
 if(!refs.length)return '<small class="suggestion">模型补充建议</small>'
 return '<div class="citations">'+refs.map(m=>allowedMaterial(m)?btn(m.kind==='row'?'open':'lesson',esc(m.title),m.kind==='row'?'FileText':'BookOpen','',keyId(m.id)+' data-path="1"',13):'<small>依据已收起或移除</small>').join('')+'</div>'
}
function skillsHTML(ev){
 if(!ev)return ''
 return `<div class="skillpanel"><h4>${ic('Layers3',17)}${ev.skills.length?'从材料中提炼的方法':'通用创作建议'}</h4>${ev.skills.length?ev.skills.map(s=>`<section><b>${esc(s.name)}</b><p>${esc(s.method)}</p>${cite(s.refs,ev)}</section>`).join(''):'<p>模型未找到有明确材料支持的共通做法，以下步骤仅供试做。</p>'}</div>`
}
function reviseHTML(ev){
 return ev?`<div class="tune"><label for="revision">在这版上继续改</label>
 <div class="refineideas">${['改为竖屏 9∶16','精简为三步','给出低成本做法'].map(t=>btn('refineIdea',t,'','','data-key="'+t+'"')).join('')}</div><textarea id="revision" rows="2" maxlength="400" placeholder="改成 9∶16，压缩到 8 秒，保留原有主色。"></textarea>${btn('revise','调整方案'+ic('ArrowRight',15),'','dark')}</div>`:''
}


function pickHTML(m,i){return `<div class="pick">
 <input type="checkbox" data-pickref="${i}" aria-label="选择 ${esc(m.title)}" ${picked.has(i)?'checked':''}>
 <details><summary><b>${esc(m.title)}</b><small>${esc(m.source)} · ${esc(m.topic)}${m.count>1?' · 合并 '+m.count+' 条':''}</small><span class="snippet">${esc(m.text)}</span>${ic('ChevronDown',16)}</summary><textarea id="excerpt${i}" rows="4" maxlength="500" aria-label="编辑第 ${i+1} 组片段">${esc(m.text)}</textarea></details></div>`}
function findMore(term){
 const value=term.trim(),outer=$('#moreOptions')
 if(!draft||!outer)return
 const matches=value?retrieve(value,available(),allowedRows(),{limit:25,maxChars:350}):[]
 const clean=previewRequest(draft.goal,matches).材料
 draft.more=matches.map((m,i)=>({...m,...clean[i]})).filter(m=>m.text).slice(0,10)
 outer.innerHTML=draft.more.map((item,i)=>{
  const on=draft.materials.findIndex(m=>m.kind===item.kind&&m.ids.includes(item.id))
  return btn('addMaterial',esc(item.title)+' · '+esc(item.source),picked.has(on)?'Check':'Plus','','data-key="'+i+'" '+(picked.has(on)?'disabled':''),15)
 }).join('')||(value?'<small>没有找到可引用的片段，试试工具名或动作。</small>':'')
}
function addMaterial(index){
 const item=draft?.more?.[index]
 if(!item||thinking)return
 if(picked.size>=6){toast('请先取消一组材料。');return}
 let i=draft.materials.findIndex(m=>m.kind===item.kind&&m.ids.includes(item.id))
 if(i===-1){
  i=draft.materials.length;draft.materials.push(item)
  $('.materials').insertAdjacentHTML('beforeend',pickHTML(item,i))
 }
 picked.add(i);updatePicks()
 const check=$('[data-pickref="'+i+'"]')
 check.checked=true
 check.closest('.pick').querySelector('details').open=true
 $('.moreMaterials').open=false
 $('#moreQuery').value='';findMore('')
 check.scrollIntoView({block:'center'})
}

let lastPlan=null,briefText='',checked=new Set()
function openAssistant(id='',restore=false,step=-1){
 active=null
 if(!restore)anchor=null
 const g=guideById(id),r=one(id)
 if(g||r){
  anchor={kind:g?'guide':'row',id}
  const part=g?.steps[step]
  if(part)anchor.step=step
  briefText=part?('把「'+g.title+'」中的「'+part[0]+'」用在我的作品里。'+part[1]+' 请给出操作步骤、提示词和验收方法。').slice(0,600):((g?g.title:label(r))+'。').slice(0,600)
  planDirty=false;lastPlan=null;savedPlanId='';checked.clear()
 }
 if(!restore&&!g&&!r&&!briefText&&query)briefText=query
 returnPlan=false
 show('拾知助手',assistantPanel(),'planner')
 if(lastPlan)paintPlan()
 agentStage(restore&&lastPlan?2:0,false)
 if(!(restore&&lastPlan)&&!matchMedia('(pointer: coarse)').matches){
  $('#brief').focus({preventScroll:true})
  $('#brief').setSelectionRange(briefText.length,briefText.length)
 }
}
function runBrief(){
 const value=draft?.previous?(draft.previous.goal+'。'+draft.goal).slice(-600):$('#brief').value.trim()
 let guides=available(),rows=allowedRows()
 if(draft){
  const ids=new Set(draft.materials.flatMap((m,i)=>picked.has(i)?m.ids:[]))
  guides=guides.filter(g=>ids.has(g.id));rows=rows.filter(r=>ids.has(r.id))
 }
 clearReview()
 if(!value){$('#brief').focus();return}
 planDirty=true;savedPlanId='';briefText=value
 $('#brief').value=value
 lastPlan=planBrief(value,guides,rows)
 checked.clear()
 paintPlan()
 agentStage(2)
}
function paintPlan(){
 const p=lastPlan,ev=evidenceOf(p.evidence)
 returnPlan=true
 $('#response').innerHTML=`<div class="modeinfo">${ev?ic('Sparkles',15)+esc(ev.model)+' · 模型生成':'快速匹配 · 本机规则'}</div><h3 tabindex="-1">${esc(p.title)}</h3><p>${esc(p.intro)}</p>
 <div class="planspread"><div class="methodsheet">
 ${skillsHTML(ev)}
 <div class="taskbar"><h4>执行步骤</h4><span id="taskprogress" role="status"></span></div>
 <div class="tasknote"><small id="taskstate" role="status"></small>${btn('saveTop',savedPlanId?'更新方案':'保存方案','Bookmark','taskstore','',15)}</div>
 <ol>${p.tasks.map((task,i)=>{
 const g=guideById(task.guideId)
 return `<li><label><input type="checkbox" value="${i}" ${checked.has(i)?'checked':''}><b>${esc(task.name)}</b></label><p>${esc(task.detail)}</p>${cite(task.refs,ev)}${g&&!g.hidden?btn('lesson',esc(g.title)+ic('ArrowUpRight',14),'BookOpen','textbtn',methodAttr(g),14):''}</li>`
 }).join('')}</ol>
 ${ev?'<div class="acceptance"><h4>'+ic('CircleCheck',17)+'验收与调整</h4><p>'+esc(ev.check)+'</p></div>':''}
 ${!ev&&p.refs.length?'<details><summary>匹配的收藏 · '+p.refs.length+'</summary>'+p.refs.map(id=>one(id)?btn('open',esc(label(one(id))),'FileText','textbtn',keyId(id)+' data-path="1"'):'').join('')+'</details>':''}
 </div><div class="planright"><div class="planoutput"><h4><label for="planprompt">创作提示词</label></h4><textarea maxlength="30000" id="planprompt" aria-label="调整提示词" rows="8">${esc(p.prompt)}</textarea>
 <div class="smallrow planbuttons">${btn('copyPlan','复制提示词','Copy','primary')}${btn('storePlan',savedPlanId?'更新方案':'保存方案','Bookmark','soft')}${ib('savePlan','导出方案','Download','',17)}</div></div>${reviseHTML(ev)||'<div class="localremark">本机匹配使用内置规则。需要重新提炼材料时，回到「写目标」选择参考材料，再确认发送给云端模型。</div>'}</div></div>`
 const progress=()=>{$('#taskprogress').textContent='已完成 '+p.tasks.filter((_,i)=>checked.has(i)).length+' / '+p.tasks.length}
 progress()
 showPlanState()
 $('#response').onchange=e=>{
  if(e.target.type!=='checkbox')return
  checked[e.target.checked?'add':'delete'](+e.target.value)
  progress()
  if(savedPlanId&&savedProgress(one(savedPlanId)))showPlanState()
 }
 $('#planprompt').oninput=e=>{p.prompt=e.target.value;planDirty=true;showPlanState()}
}
function showPlanState(){
 const label=$('#taskstate')
 if(!label)return
 label.textContent=!savedPlanId?'草稿仅在本页，保存后可继续':planDirty?'勾选进度自动保存，提示词待更新':'勾选进度自动保存'
 for(const b of $$('#response [data-do=storePlan],#response [data-do=saveTop]'))b.innerHTML=ic('Bookmark',16)+(savedPlanId?'更新方案':'保存方案')
}
async function copyPlan(){
 try{await navigator.clipboard.writeText(lastPlan.prompt);toast('提示词已复制')}
 catch{$('#planprompt').select();toast('已选中提示词，请用系统复制')}
}
function savePlan(){
 const p=lastPlan,ev=evidenceOf(p.evidence)
 const refs=t=>!ev||!Array.isArray(t.refs)?'':t.refs.length?' 〔依据 '+t.refs.map(n=>ev.links[n-1]).filter(m=>m&&allowedMaterial(m)).map(m=>m.title).join('、')+'〕':' 〔模型补充建议〕'
 const methods=ev?['生成模型 · '+ev.model,'## 提炼的方法',...ev.skills.map(s=>'- '+s.name+'　'+s.method+refs(s)),'## 执行步骤']:[]
 download('拾知-创作方案-'+today()+'.md',['# '+p.title,briefText,p.intro,...methods,...p.tasks.map((s,i)=>'- ['+(checked.has(i)?'x':' ')+'] '+s.name+'\n\n  '+s.detail+refs(s)),...(ev?['## 验收与调整',ev.check]:[]),'## 提示词',p.prompt].join('\n\n'))
}


const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let disposePlayer=null
function stopPlayer(){if(disposePlayer){disposePlayer();disposePlayer=null}}
function playLesson(id,from=0){
 const g=guideById(id)
 if(!g?.steps.length)return
 active=null
 const times=[0]
 for(const duration of timings(g))times.push(times.at(-1)+duration)
 const total=times.at(-1)
 const chapter=(step,i)=>`<button type="button" data-part="${i}" aria-label="第 ${i+1} 步 ${esc(step[0])}，从 ${times[i]} 秒开始" title="${esc(step[0])}">
  <b>${pad(i+1)}</b><span>${esc(step[0])}</span><time datetime="PT${times[i]}S">${clock(times[i])}</time></button>`
 show(g.title,`<div class="playergrid">
 <div class="theatre">
 <canvas width="960" height="540" role="img" aria-label="${esc(g.title)}的分步动画"></canvas>
 <div class="controls">
 <div class="track"><input id="timeline" aria-label="讲解进度" type="range" step="0.05" min="0" max="${total}" value="0">
 ${times.slice(1,-1).map(s=>'<i aria-hidden="true" style="left:'+100*s/total+'%"></i>').join('')}</div>
 <div class="transport">
 ${ib('skipBack','上一步','ChevronLeft','',20)}
 <button type="button" id="toggle" aria-keyshortcuts="Space"></button>
 ${ib('skipNext','下一步','ChevronRight','',20)}
 <output id="elapsed" for="timeline" aria-live="off"></output>
 <button type="button" id="readAloud" title="用本机中文语音朗读" aria-pressed="false" hidden>朗读</button>
 <button id="speed" type="button" aria-label="调整播放速度" title="调整播放速度">1×</button>
 </div></div></div>
 <div class="playtext">
 <div class="sceneLabel">${ic('ListVideo',18)}动态讲解<span id="sceneCount"></span>
 <button id="loopStep" type="button" aria-pressed="false" title="播放时循环当前步骤">${ic('RefreshCcw',15)}循环本步</button></div>
 <div class="scenesteps" role="group" aria-label="跳到讲解步骤">${g.steps.map(chapter).join('')}</div>
 <div id="caption" aria-live="polite" aria-atomic="true"></div>
 </div></div>
 <div class="dialogfoot">${btn('lesson','阅读手册','BookOpen','plain',methodAttr(g),16)}<div class="grow"></div>${btn('assistant','整课方案','Sparkles','soft',methodAttr(g),16)}${promptButton(g,'primary')}</div>`,'player')
 const canvas=modal.querySelector('canvas'),ctx=canvas.getContext('2d')
 const slider=$('#timeline'),toggle=$('#toggle'),voice=$('#readAloud'),speed=$('#speed'),loop=$('#loopStep')
 const prev=modal.querySelector('[data-do=skipBack]'),next=modal.querySelector('[data-do=skipNext]')
 const chapters=modal.querySelector('.scenesteps'),parts=[...chapters.children]
 const caption=$('#caption'),elapsed=$('#elapsed'),synth=window.speechSynthesis
 let frame=0,last=0,at=Math.min(from,total),section=-1,playing=false,rate=1,looping=false
 let speaking=false,localVoice,said=false
 function detectVoice(){
  localVoice=synth?.getVoices().find(v=>v.localService&&/^zh[-_](CN|Hans)/i.test(v.lang))
  voice.hidden=!localVoice
 }
 function silence(){if(said){synth?.cancel();said=false}}
 function narrate(){
  silence()
  if(!playing||!speaking||!localVoice)return
  const utter=new SpeechSynthesisUtterance(g.steps[section].join('。'))
  utter.voice=localVoice;utter.lang=localVoice.lang;utter.rate=rate
  said=true;synth.speak(utter)
 }
 detectVoice()
 synth?.addEventListener('voiceschanged',detectVoice)
 voice.onclick=()=>{
  speaking=!speaking
  voice.setAttribute('aria-pressed',String(speaking))
  voice.setAttribute('aria-label',speaking?'关闭朗读':'开启朗读')
  narrate()
 }
 function draw(){
  let i=times.findIndex(x=>x>at)-1
  if(i<0)i=g.steps.length-1
  if(i!==section){
   section=i
   parts.forEach((b,j)=>b.setAttribute('aria-current',j===i?'step':'false'))
   // Scroll just the chapter list, never move the player or the page.
   const item=parts[i]
   const dx=item.offsetLeft-chapters.scrollLeft,dy=item.offsetTop-chapters.scrollTop
   if(dx<0||dx+item.offsetWidth>chapters.clientWidth)chapters.scrollLeft=item.offsetLeft
   if(dy<0||dy+item.offsetHeight>chapters.clientHeight)chapters.scrollTop=item.offsetTop
   $('#sceneCount').textContent=pad(i+1)+' / '+pad(g.steps.length)
   caption.innerHTML='<h3>'+esc(g.steps[i][0])+'</h3><p>'+esc(g.steps[i][1])+'</p>'+
    btn('applyStep','用这一步做方案'+ic('ArrowUpRight',14),'Sparkles','applystep',methodAttr(g)+' data-key="'+i+'"',15)
   canvas.setAttribute('aria-label',g.title+'，'+g.steps[i][0])
   next.disabled=i===g.steps.length-1
   narrate()
  }
  prev.disabled=at===0
  const t=(at-times[i])/(times[i+1]-times[i])
  if(ctx){
   const width=canvas.width,height=canvas.height
   ctx.save()
   if(g.id==='camera-flight')drawFlight(ctx,width,height,i,t)
   else drawScene(ctx,width,height,g,i,t)
   ctx.restore()
  }
  slider.value=at
  slider.style.setProperty('--played',100*at/total+'%')
  const time=clock(at)+' / '+clock(total)
  if(elapsed.textContent!==time){elapsed.textContent=time;slider.setAttribute('aria-valuetext',time)}
 }
 function tick(now){
  if(!playing)return
  at+=(last?Math.min(.13,(now-last)/1000):0)*rate
  last=now
  if(looping&&at>=times[section+1]){
   at=times[section]+(at-times[section+1])
   narrate()
  }
  at=Math.min(total,at)
  draw()
  if(at>=total){setPlayback(false);return}
  frame=requestAnimationFrame(tick)
 }
 function setPlayback(on){
  cancelAnimationFrame(frame)
  playing=on&&!document.hidden
  if(playing&&at>=total)at=looping?times[section]:0
  last=0
  toggle.innerHTML=playing?'<i></i><i></i>':ic(at>=total?'RotateCcw':'Play',18)
  const label=playing?'暂停':at>=total?'重播':'播放'
  toggle.setAttribute('aria-label',label)
  toggle.title=label+' · 空格键'
  if(!playing)silence()
  else {
   if(at>=times[section]&&at<times[section+1])narrate()
   frame=requestAnimationFrame(tick)
  }
 }
 function seek(value){
  at=Math.max(0,Math.min(total,value));last=0
  draw()
  if(at>=total||!playing)setPlayback(false)
 }
 toggle.onclick=()=>setPlayback(!playing)
 prev.onclick=()=>seek(times[Math.max(0,section-1)])
 next.onclick=()=>seek(times[section+1])
 slider.oninput=()=>seek(+slider.value)
 parts.forEach((el,i)=>el.onclick=()=>{
  if(i===section)narrate()
  seek(times[i])
 })
 loop.onclick=()=>{
  looping=!looping
  loop.setAttribute('aria-pressed',String(looping))
  loop.title=looping?'关闭循环，继续顺序播放':'播放时循环当前步骤'
 }
 speed.onclick=()=>{
  rate=({1:1.25,1.25:1.5,1.5:2,2:.75,.75:1})[rate]
  speed.textContent=rate+'×'
  speed.setAttribute('aria-label','调整播放速度，当前 '+rate+' 倍')
  narrate()
 }
 function keys(e){
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(e.key===' '&&!e.target.closest('button')){e.preventDefault();if(!e.repeat)toggle.click()}
  if(e.target!==slider&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();seek(at+(e.key==='ArrowLeft'?-3:3))}
 }
 function pause(){setPlayback(false);recordPlayback(g,at,total)}
 function visibility(){if(document.hidden)pause()}
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('pagehide',pause)
 reduced.addEventListener('change',pause)
 modal.addEventListener('keydown',keys)
 disposePlayer=()=>{
  recordPlayback(g,at,total)
  playing=false
  cancelAnimationFrame(frame);silence()
  synth?.removeEventListener('voiceschanged',detectVoice)
  modal.removeEventListener('keydown',keys)
  document.removeEventListener('visibilitychange',visibility)
  window.removeEventListener('pagehide',pause)
  reduced.removeEventListener('change',pause)
 }
 draw();setPlayback(!reduced.matches);toggle.focus({preventScroll:true})
}


// Save plans as ordinary workspace records. Validate imported checklist metadata
// before making it interactive, including data from older JSON backups.
function isPlan(row){
 const p=row?.plan
 return !!p&&p.version===1&&typeof p.goal==='string'&&typeof p.title==='string'&&
  Array.isArray(p.tasks)&&p.tasks.length<=30&&p.tasks.every(t=>typeof t?.name==='string'&&typeof t.detail==='string'&&typeof t.guideId==='string')&&
  Array.isArray(p.checked)&&p.checked.every(Number.isInteger)&&Array.isArray(p.refs)&&p.refs.every(x=>typeof x==='string')
}
let savedPlanId=''
function storePlan(){
 if(!lastPlan)return
 const p=lastPlan,old=one(savedPlanId)
 if(old?.deleted){toast('这个方案已在回收站中，请先恢复。');return}
 const plan={version:1,updatedAt:new Date().toISOString(),title:p.title,goal:briefText,tasks:p.tasks,refs:p.refs,checked:[...checked],evidence:evidenceOf(p.evidence)}
 const rec=normalize({title:old?.title||briefText.slice(0,54),summary:p.intro,source:'other',author:'拾知助手',body:p.prompt,tags:['创作方案'],url:''},old)
 rec.summary=p.intro;rec.plan=plan;rec.folder='我的方案';rec.ai=true
 rec.points=p.tasks.map((t,i)=>(checked.has(i)?'☑ ':'☐ ')+t.name+'　'+t.detail)
 const match=state.items.find(x=>x.id!==rec.id&&InboxIO.key(x)===InboxIO.key(rec))
 if(match){toast('已有相同的方案，可到「我的方案」或回收站查看。');return}
 if(old)Object.assign(old,rec)
 else state.items.unshift(rec)
 savedPlanId=rec.id;planDirty=false
 persist();render();showPlanState()
 toast(isLocal?'已存入本机「我的方案」':'已存入「我的方案」，可在同步完成后跨设备继续')
}
function resumePlan(id){
 const r=one(id)
 if(!isPlan(r)||!visible(r))return
 planDirty=false;anchor=null
 const p=r.plan
 checked=new Set(p.checked);briefText=p.goal;savedPlanId=r.id
 lastPlan={title:p.title,intro:r.summary,tasks:structuredClone(p.tasks),prompt:r.body,evidence:evidenceOf(p.evidence),refs:p.refs.filter(x=>one(x)&&canRecommend(one(x)))}
 openAssistant('',true)
}

// Navigation and continuity. No query text, private plans or excerpts are
// written to web storage by these controls.
let homeBrief='', rememberedStart='',planFilter='全部', planOrder='最近更新', planDirty=false
let returnScroll=0
const playbackKey='shizhi-position-v1:'+(isLocal?'demo':'personal')
let latestPlayback
try{latestPlayback=JSON.parse(sessionStorage.getItem(playbackKey))}catch{}
const mobileNav=document.createElement('nav')
mobileNav.id='pocket'
mobileNav.setAttribute('aria-label','常用页面')
document.body.append(mobileNav)
function drawPocket(){
 const list=[['today','今日','LayoutGrid'],['guide','手册','BookOpen'],['classroom','课堂','ListVideo'],['all','收藏','LibraryBig'],['plans','方案','Bookmark']]
 mobileNav.innerHTML=list.map(([key,name,icon])=>
  btn('nav','<span>'+name+'</span>',icon,'',
   'data-key="'+key+'"'+(view===key?' aria-current="page"':''),21)).join('')
 topbar.querySelector('.menu-toggle').setAttribute('aria-expanded',String(innerWidth<900?document.body.classList.contains('menu-open'):!document.body.classList.contains('collapsed')))
}
function updateTray(open){
 const mobile=innerWidth<900
 document.body.classList.toggle(mobile?'menu-open':'collapsed',mobile?open:!open)
 if(mobile){
  document.querySelector('main').inert=open
  mobileNav.inert=open
  if(open)side.querySelector('.mobile-close')?.focus({preventScroll:true})
  else if(side.contains(document.activeElement))topbar.querySelector('.menu-toggle')?.focus({preventScroll:true})
 }
 topbar.querySelector('.menu-toggle')?.setAttribute('aria-expanded',String(open))
}
matchMedia('(max-width:899px)').addEventListener('change',()=>{
 document.body.classList.remove('menu-open')
 document.querySelector('main').inert=mobileNav.inert=false
 if(ready)drawPocket()
})
function quickStudio(){
 return `<section class="launchpad" aria-label="拾知助手">
   <div class="airmail"><h2>${ic('Sparkles',20)}拾知助手</h2>
   <button type="button" data-do="assistant" class="enter-agent">打开助手${ic('ArrowUpRight',15)}</button></div>
   <form id="start-form">
    <label for="start-brief">这次想创作什么？</label>
    <textarea id="start-brief" maxlength="600" rows="2" placeholder="比如，把一张咖啡照片做成 15 秒竖屏广告">${esc(homeBrief)}</textarea>
    <div class="startrow">${btn(rememberedStart?'restoreStart':'tryIdea',rememberedStart?'恢复输入':'换个灵感','RefreshCcw','textbtn','',14)}
      <button type="submit" class="dark">${homeBrief.trim()?'选择材料':'开始创作'}${ic('ArrowRight',16)}</button>
    </div>
   </form>
 </section>`
}
let ideaCursor=0
function syncStart(value){
 homeBrief=value
 const b=$('#start-form [type=submit]')
 if(b)b.innerHTML=(value.trim()?'选择材料':'开始创作')+ic('ArrowRight',16)
}
function markInspiration(){
 const b=$('.startrow .textbtn')
 if(!b)return
 b.dataset.do=rememberedStart?'restoreStart':'tryIdea'
 b.innerHTML=ic('RefreshCcw',14)+(rememberedStart?'恢复输入':'换个灵感')
}
function cycleIdea(){
 const node=$('#start-brief')
 if(!node)return
 const ideas=['将一张风景图拆成三层，做 6 秒缓慢推进的镜头。','为夏日音乐节设计三张 4∶5 系列海报，统一排版。','给街拍人像换成傍晚的草坡，保留五官和发型。','为咖啡新品写一支 15 秒竖屏广告分镜。']
 if(node.value.trim()&&!ideas.includes(node.value)){rememberedStart=node.value;markInspiration()}
 const next=ideas[ideaCursor++%ideas.length]
 node.value=next
 syncStart(next);node.focus()
}
main.addEventListener('input',e=>{if(e.target.id==='start-brief')syncStart(e.target.value)})
main.addEventListener('submit',e=>{
 if(e.target.id!=='start-form')return
 e.preventDefault()
 const phrase=$('#start-brief').value.trim()
 if(!phrase){openAssistant();return}
 openAssistant()
 $('#brief').value=phrase
 prepareBrief()
})
function recordPlayback(g,at,total){
 if(!Number.isFinite(at))return
 if(at<1||at>=total-.1){
  if(latestPlayback?.id!==g.id)return
  latestPlayback=null
 }else latestPlayback={id:g.id,at:Math.round(at*10)/10}
 try{
  if(latestPlayback)sessionStorage.setItem(playbackKey,JSON.stringify(latestPlayback))
  else sessionStorage.removeItem(playbackKey)
 }catch{}
}
function playPoint(){
 if(!latestPlayback||!Number.isFinite(latestPlayback.at))return
 const guide=available().find(g=>g.id===latestPlayback.id&&g.steps.length)
 if(guide&&latestPlayback.at>0&&latestPlayback.at<totalTime(guide))return {guide,at:latestPlayback.at}
}
function progressOf(r){
 const p=r.plan,marked=new Set(p.checked),total=p.tasks.length
 const count=p.tasks.filter((_,i)=>marked.has(i)).length
 const step=p.tasks.find((_,i)=>!marked.has(i))
 return {total,count,step,done:total>0&&!step}
}
function updatedTime(r){return Date.parse(r.plan.updatedAt)||Date.parse(r.savedAt)||0}
function orderedPlans(rows){
 return [...rows].sort((a,b)=>updatedTime(b)-updatedTime(a))
}
function continueWork(){
 if(date!==today())return ''
 const point=playPoint()
 const plan=orderedPlans(activeRows().filter(r=>isPlan(r)&&canRecommend(r)&&!progressOf(r).done))[0]
 if(!point&&!plan&&!planDirty)return ''
 const make=(action,title,desc,kind,icon,data='')=>btn(action,`<span class="returnbadge">${ic(icon,19)}</span>
 <span class="returntext"><small>${esc(kind)}</small><strong>${esc(title)}</strong><span>${esc(desc)}</span></span>${ic('ChevronRight',18)}`,'','returnentry',data)
 const lesson=point?make('continueLesson',point.guide.title,clock(point.at)+' / '+clock(totalTime(point.guide)),'继续观看','Play'):''
 const task=plan&&progressOf(plan)
 const project=planDirty&&lastPlan?make('planBack',lastPlan.title,'未保存的编辑 · 仅当前页面','继续编辑','Pencil'):
  plan?make('resumePlan',plan.title,'下一步 · '+(task.step?.name||'查看方案'),'继续创作　'+task.count+' / '+task.total,'WandSparkles',keyId(plan.id)):''
 return `<section class="returnlane" aria-label="接着上次继续">${project}${lesson}</section>`
}
function savedProgress(r){
 if(!r||!isPlan(r)||r.deleted)return false
 const valid=r.plan.tasks.flatMap((_,i)=>checked.has(i)?[i]:[])
 r.plan.checked=valid;r.plan.updatedAt=new Date().toISOString()
 r.points=r.plan.tasks.map((t,i)=>(checked.has(i)?'☑ ':'☐ ')+t.name+'　'+t.detail)
 persist()
 return true
}
function filteredPlans(plans){
 const filtered=orderedPlans(plans.filter(r=>planFilter==='全部'||(planFilter==='已星标'?r.starred:progressOf(r).done===(planFilter==='已完成'))))
 if(planOrder==='最早更新')filtered.reverse()
 else if(planOrder==='标题排序')filtered.sort((a,b)=>label(a).localeCompare(label(b),'zh-CN'))
 return filtered
}
function exportProjects(){
 const list=filteredPlans(libraryRows())
 if(!list.length){toast('没有可以导出的方案');return}
 const body=list.map(r=>{
  const p=r.plan
  return ['## '+md(label(r)),md(p.goal),md(r.summary),...p.tasks.map((t,i)=>'- ['+(p.checked.includes(i)?'x':' ')+'] '+md(t.name)+'　'+md(t.detail)),'### 创作提示词',md(r.body)].join('\n\n')
 })
 download('拾知-我的方案-'+today()+'.md',['# 我的方案',...body].join('\n\n'))
}
function projectPage(rows){
 const plans=rows.filter(isPlan)
 const headings=['全部','进行中','已完成','已星标']
 const filtered=filteredPlans(plans)
 seq=filtered.map(r=>r.id)
 const tabs=headings.map(name=>btn('planFilter',name,'',planFilter===name?'active':'','data-key="'+name+'" aria-pressed="'+(planFilter===name)+'"')).join('')
 const row=r=>{
  const {total,count,done,step}=progressOf(r)
  const tags=keyId(r.id),src=asset(/广告|短片|分镜|视频/.test(r.title+' '+r.plan.title)?2:tileArt({title:r.title+' '+r.plan.title,group:getGroup(r)}))
  return `<article class="projectrow" data-do="resumePlan" ${tags}>
    <img src="${src}" alt="" loading="lazy">
    <div class="projecttext">
     <div class="projectstamp"><span>${done?'已完成':'进行中'}</span>${esc(new Date(updatedTime(r)).toLocaleDateString('zh-CN'))} 更新</div>
     <h3>${btn('resumePlan',esc(label(r)||r.plan.title),'','',tags)}</h3>
     <p>${step?'下一步 · '+esc(step.name):'所有步骤已完成，查看提示词与方案'}</p>
     <div class="projectprogress"><progress value="${count}" max="${total||1}" aria-label="完成进度"></progress>${count} / ${total} 步</div>
    </div>
    <div class="projecttools">${ib('star',r.starred?'取消星标':'加星标','Star',tags,18,r.starred?'gold':'')}${ib('more','更多操作','Ellipsis',tags)}</div></article>`
 }
 const empty=!plans.length&&!query&&planFilter==='全部'
 return `<div class="sectionbar projects-title"><h2>我的方案<span>${plans.length}</span></h2>${btn('newPlan','新建方案','Plus','primary')}</div>
 <p class="projectnote">勾选进度自动保存，修改提示词后请点击「更新方案」。</p>
 ${empty?'':`<div class="filters projectfilters">${tabs}<select id="planOrder" aria-label="方案排序">${['最近更新','最早更新','标题排序'].map(v=>opt(v,v,planOrder)).join('')}</select></div>`}
 ${filtered.length?`<div class="projects">${filtered.slice(0,nShown).map(row).join('')}</div>${filtered.length>nShown?btn('moreRows','加载更多','ChevronDown','soft load'):''}`:
 empty?`<section class="firstproject"><img src="./about/ocean-small.webp" alt=""><div><h3>从一个想法开始</h3><p>把收藏变成分镜、海报或生图方案，保存后在这里继续。</p>${btn('assistant','打开拾知助手'+ic('ArrowRight',16),'Sparkles','dark')}</div></section>`:
 `<section class="empty">${ic('Bookmark',28)}<h3>没有匹配的方案</h3>${btn('resetPlans','查看全部方案','','soft')}</section>`}`
}

// One dialog, one in-memory search. No query is submitted or added to workspace history.
function openFinder(initial=''){
 if(modal.open||!ready)return
 document.body.classList.remove('menu-open')
 const filters={all:'全部',guide:'手册',lesson:'课堂',item:'收藏',plan:'方案'}
 const headings={action:'快捷操作',guide:'创作手册',lesson:'动态课堂',item:'灵感收藏',plan:'我的方案'}
 const actions=[
  ['拾知助手','从收藏定制创作方案','Sparkles',()=>openAssistant()],
  ['添加收藏','粘贴文字或导入文件','Plus',()=>add()],
  ['自动采集中心','连接浏览器扩展，查看收录记录','Inbox','collector'],
  ['动态课堂','查看分步讲解','ListVideo','classroom'],
  ['我的方案','继续上次的创作','WandSparkles','plans'],
  ['创作手册','查找可复用的方法','BookOpen','guide'],
  ['今日工作台','回到每日精选','LayoutGrid','today']
 ]
 const clean=v=>String(v??'').normalize('NFKC').toLowerCase()
 const names=Object.keys(sourceNames)
 // Build collection text only when needed. Discard the index on close.
 let documents=null,filter='all',current=-1,results=[],batch=30
 const buttons=Object.entries(filters).map(([key,name])=>`<button type="button" data-find-filter="${key}" aria-pressed="${key==='all'}">${name}</button>`).join('')
 show('全局搜索',`<div class="findpanel">
  <div class="findbox">${ic('Search',20)}
   <input id="finderInput" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="120" enterkeyhint="go" role="combobox" aria-label="搜索整个工作台" aria-autocomplete="list" aria-controls="finderResults" aria-expanded="true" placeholder="搜索手册、课堂、收藏和方案">
   <button type="button" class="iconbtn" id="finderClear" hidden aria-label="清空搜索">${ic('X',16)}</button>
  </div>
  <div class="findfilters" role="group" aria-label="搜索范围">${buttons}</div>
  <div class="findscroll">
   <div id="finderResults" role="listbox" aria-label="搜索结果"></div>
   <div class="findempty" hidden>${ic('Search',28)}<b>没有匹配的内容</b><span>换个关键词，或切换搜索范围。</span></div>
   <button type="button" id="finderMore" hidden>加载更多 ${ic('ChevronDown',15)}</button>
  </div>
  <div class="findfoot"><span id="finderCount" role="status"></span><div><kbd>↑</kbd><kbd>↓</kbd> 选择　<kbd>Enter</kbd> 打开　<kbd>Esc</kbd> 关闭</div></div>
 </div>`,'finder')
 const panel=$('.findpanel'),input=$('#finderInput'),box=$('#finderResults'),scroller=panel.querySelector('.findscroll')
 const clear=$('#finderClear'),count=$('#finderCount'),more=$('#finderMore'),empty=panel.querySelector('.findempty')
 function matchingRows(parts){
  documents??=activeRows().filter(canRecommend).map(row=>{
   const plan=isPlan(row)?row.plan:null
   const title=clean([label(row),row.title,plan?.title,plan?.goal].join(' '))
   const source=names.includes(row.source)?row.source:'other'
   const text=clean([title,row.author,row.summary,row.caption?.method,row.body,row.note,row.folder,getGroup(row),sourceNames[source],row.tags?.join(' '),row.points?.join(' ')].join(' '))
   return {row,plan,source,title,text}
  })
  return documents.filter(d=>parts.every(p=>d.text.includes(p)))
   .map(d=>({...d,priority:parts.reduce((n,p)=>n+Number(d.title.includes(p)),0)}))
   .sort((a,b)=>b.priority-a.priority||Number(!!b.row.starred)-Number(!!a.row.starred)||Date.parse(b.row.savedAt)-Date.parse(a.row.savedAt))
 }
 function collect(){
  const term=input.value.trim(),parts=term?clean(term).split(/\s+/):[]
  if(!term&&filter==='all')return {action:actions}
  const groups={}
  if(filter==='all'||filter==='guide'||filter==='lesson'){
   const guides=Studio.search(available(),term,SEED.areas)
   if(filter!=='lesson')groups.guide=guides
   if(filter!=='guide')groups.lesson=guides.filter(g=>g.steps.length)
  }
  if(filter==='all'||filter==='item'||filter==='plan'){
   const rows=matchingRows(parts)
   if(filter!=='plan')groups.item=rows.filter(d=>!d.plan)
   if(filter!=='item')groups.plan=rows.filter(d=>d.plan)
  }
  if(filter==='all')groups.action=actions.filter(a=>parts.every(p=>a[0].includes(p)))
  return groups
 }
 function describe(kind,data){
  if(kind==='action')return [ic(data[2],19),data[0],data[1]]
  if(kind==='guide')return [ic('BookOpen',18),data.title,[data.group,data.starred?'常用':'阅读手册'].filter(Boolean).join(' · ')]
  if(kind==='lesson')return [ic('Play',17),data.title,'播放讲解 · '+clock(totalTime(data))]
  const {row,plan,source}=data
  if(plan){
   const progress=plan.tasks.filter((_,i)=>plan.checked.includes(i)).length
   return [ic('WandSparkles',18),label(row),'已完成 '+progress+' / '+plan.tasks.length+' 步']
  }
  return [logo(source),label(row),[sourceNames[source],row.author||getGroup(row)].filter(Boolean).join(' · ')]
 }
 function highlight(index,scroll){
  const old=box.querySelector('[aria-selected=true]')
  if(old)old.setAttribute('aria-selected','false')
  current=index
  const option=box.querySelector('[data-find-index="'+index+'"]')
  if(!option){input.removeAttribute('aria-activedescendant');return}
  option.setAttribute('aria-selected','true')
  input.setAttribute('aria-activedescendant',option.id)
  if(scroll)option.scrollIntoView({block:'nearest'})
 }
 function renderFinder(expanding=false){
  const groups=collect(),all=filter==='all',prev=results.length
  results=[]
  let html='',total=0
  for(const [key,items] of Object.entries(groups)){
   if(!items.length)continue
   total+=items.length
   const limit=all?(key==='action'?actions.length:4):batch
   html+=`<div role="group" aria-label="${headings[key]}"><div class="findsection" aria-hidden="true">${headings[key]}${key==='action'?'':'<small>'+items.length+'</small>'}</div>`
   for(const data of items.slice(0,limit)){
    const i=results.push([key,data])-1
    const [icon,title,description]=describe(key,data)
    html+=`<button type="button" tabindex="-1" role="option" aria-selected="false" data-find-index="${i}" data-find-kind="${key}" id="findOption${i}">
     <span class="findicon">${icon}</span><span class="findtext"><b>${esc(title)}</b><small>${esc(description)}</small></span>${ic('ArrowUpRight',16,'findarrow')}
    </button>`
   }
   html+='</div>'
  }
  box.innerHTML=html
  more.hidden=all||total<=batch
  empty.hidden=total>0
  count.textContent=!input.value.trim()&&all?'只在当前空间搜索':total>results.length?'显示 '+results.length+' / '+total+' 项，按分类查看更多':total+' 项结果'
  clear.hidden=!input.value
  if(!expanding)scroller.scrollTop=0
  highlight(!total?-1:expanding?prev:0,expanding)
 }
 function choose(index){
  const selected=results[index]
  if(!selected)return
  const [kind,data]=selected
  if(kind==='action'){
   const act=data[3]
   if(typeof act==='string'){close();navigate(act);return}
   act()
  }else if(kind==='guide')readLesson(data.id)
  else if(kind==='lesson')playLesson(data.id)
  else if(kind==='plan')resumePlan(data.row.id)
  else detail(data.row.id)
  if(modal.open&&!modal.contains(document.activeElement)){
   const title=modal.querySelector('#dt')
   if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
  }
 }
 input.oninput=()=>{batch=30;renderFinder()}
 input.onkeydown=e=>{
  if(e.isComposing||e.keyCode===229||e.ctrlKey||e.metaKey||e.altKey||!results.length)return
  if(e.key==='Enter'){e.preventDefault();choose(current)}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   const next=current+(e.key==='ArrowDown'?1:-1)
   if(next===results.length&&!more.hidden){batch+=30;renderFinder(true)}
   else highlight((next+results.length)%results.length,true)
  }
 }
 panel.onclick=e=>{
  const category=e.target.closest('[data-find-filter]'),result=e.target.closest('[data-find-index]')
  if(result){choose(Number(result.dataset.findIndex));return}
  if(category){
   filter=category.dataset.findFilter
   for(const b of panel.querySelectorAll('[data-find-filter]'))b.setAttribute('aria-pressed',String(b===category))
  }else if(clear.contains(e.target))input.value=''
  else if(more.contains(e.target)){batch+=30;renderFinder(true);input.focus({preventScroll:true});return}
  else return
  batch=30;renderFinder();input.focus({preventScroll:true})
 }
 box.onpointermove=e=>{
  const el=e.target.closest('[data-find-index]')
  if(e.pointerType==='mouse'&&el&&current!==Number(el.dataset.findIndex))highlight(Number(el.dataset.findIndex),false)
 }
 input.value=String(initial).slice(0,120)
 renderFinder()
 input.focus({preventScroll:true});input.select()
}

// Shared by the extension worker and the private desk. Reconstruct post URLs
// from accepted identifiers. No arbitrary fields or signed URLs cross the bridge.
function safeText(raw,limit){
  if(typeof raw!=='string')return ''
  return raw.slice(0,limit*2).normalize('NFC')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]/g,'')
    .replace(/(?:https?:\/\/|www\.)[^\s，。！？）】]+/gi,' ')
    .replace(/\b(?:github_pat_|ghp_|sk-)[\w-]{12,}/ig,'[已隐藏]')
    .replace(/(?:xsec_token|access_token|sessionid|api_key)=[^\s&，。]+/gi,'[已隐藏]')
    .replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,limit)
}
function cleanCapture(raw){
  if(!raw||typeof raw.url!=='string'||raw.url.length>4096)return null
  let u
  try{u=new URL(raw.url)}catch{return null}
  if(u.protocol!=='https:'||u.username||u.password||u.port)return null
  const {hostname:h,pathname:p,searchParams:q}=u
  const source=raw.source
  let url,id
  if(source==='x'&&['x.com','twitter.com'].includes(h)){
    const match=p.match(/^\/([a-z0-9_]{1,30}|i\/web)\/status\/(\d{1,25})(?:\/(?:photo|video)\/\d+)?\/?$/i)
    if(match)url='https://x.com/'+match[1]+'/status/'+match[2]
  }else if(source==='xhs'&&h==='www.xiaohongshu.com'){
    id=p.match(/^\/(?:explore|discovery\/item|search_result|user\/profile\/[\w-]+)\/([\w-]{8,80})\/?$/)?.[1]
    if(id)url='https://www.xiaohongshu.com/explore/'+id
  }else if(source==='bili'&&h==='www.bilibili.com'){
    id=p.match(/^\/(video\/(?:BV[\w]{6,24}|av\d+)|read\/cv\d+|opus\/\d+)\/?$/i)?.[1]
    const part=q.get('p')
    if(id)url='https://www.bilibili.com/'+id+(/^video/.test(id)&&/^\d{1,5}$/.test(part)&&Number(part)>1?'?p='+Number(part):'')
  }else if(source==='wx'&&h==='mp.weixin.qq.com'){
    const biz=q.get('__biz'),mid=q.get('mid'),idx=q.get('idx')||'1'
    if(/^\/s\/[\w-]{5,100}\/?$/.test(p))url=u.origin+p.replace(/\/$/,'')
    if(p==='/s'&&biz&&/^[a-z0-9+/=_-]{3,100}$/i.test(biz)&&mid&&/^\d{1,25}$/.test(mid)&&/^\d{1,4}$/.test(idx))
      url=u.origin+'/s?'+new URLSearchParams({__biz:biz,mid,idx})
  }
  if(!url)return null
  const body=safeText(raw.body,12000),title=safeText(raw.title,220)||body.slice(0,65)
  if(!title)return null
  const time=Date.parse(raw.savedAt)
  const savedAt=new Date(Number.isFinite(time)&&time>946684800000&&time<=Date.now()+300000?time:Date.now()).toISOString()
  return {source,url,title,author:safeText(raw.author,100),body,savedAt}
}

// Deliberately conservative. A source can be enabled without allowing a
// whole personal reading list to leave the browser.
function relevant(item){
  const text=(item.title+' '+item.body).normalize('NFKC')
  return /(?:^|[^a-z])(?:ai|agi|aigc|genai|llms?|gpt|gpts|lora|flux|sdxl|veo|sora|kling|runway|agents?|rag|mcp|vibe coding|dall.e)(?![a-z])|人工智能|智能体|机器学习|神经网络|生成式|扩散模型|语言模型|多模态|大模型|文生图|图生图|图生视频|文生视频|提示词|生图|生成视频|向量检索|智谱|通义千问|可灵|即梦|海螺视频|混元视频|文心一言|文心一格|通义灵码|豆包|通义万相|元宝大模型|OpenAI|ChatGPT|DeepSeek|Gemini|Midjourney|Claude|ComfyUI|Stable Diffusion|Qwen|Codex|Cursor AI|Hailuo|Seedance|Seedream|nano.?banana|HunyuanVideo|KlingAI|Wan2[.]|Vidu AI|Lovart|NotebookLM|Figma Make|Hugging ?Face|prompt engineering/i.test(text)
}

// The desk owns eligibility and history. Only send a few canonical URLs to
// the local extension. Never include notes, tokens, titles or a full library.
const captionOutcomes={retry:'字幕检查未完成，将自动重试',ready:'已提炼字幕',weak:'已获取字幕，未识别出明确的创作操作',none:'暂无可用字幕',gone:'视频或分集不可用',
 restricted:'当前账号无权读取此视频',large:'字幕过长，暂未处理',unverified:'未能核实字幕来源',expired:'字幕链接已失效'}
const captionIssues={login:'请在此浏览器登录 B 站，再重试字幕。',limited:'B 站暂时限制访问，已暂停查询，稍后自动恢复。',
 network:'字幕服务暂时连不上，稍后自动重试。',format:'暂时无法识别字幕格式，稍后自动重试。'}
const captionReady=r=>r?.caption?.status==='ready'&&Array.isArray(r.caption.steps)&&r.caption.steps.length>0
const captionCapable=()=>typeof autoState?.config?.captions==='boolean'&&autoState.version!=='2.1.0'
const captionOn=()=>!isLocal&&ready&&captionCapable()&&autoState?.config.enabled&&autoState.config.sources.bili&&autoState.config.captions
const captionClock=t=>{
 const s=Math.max(0,Math.floor(t)),pad=n=>String(n).padStart(2,'0')
 return (s>=3600?Math.floor(s/3600)+':':'')+pad(Math.floor(s/60)%60)+':'+pad(s%60)
}
function captionURL(r){
 if(r.source!=='bili'||typeof r.url!=='string')return ''
 const url=cleanCapture({url:r.url,source:'bili',title:'视频'})?.url
 return /^https:\/\/www\.bilibili\.com\/video\/(?:BV[a-zA-Z0-9]{10}|av[1-9]\d{0,15})(?:\?p=\d{1,5})?$/.test(url)?url:''
}
function canCheckVideo(r){
 if(!r||r.source!=='bili'||r.deleted||r.visibility==='hide'||r.captureFrozen||r.kind==='手动'||!visible(r)||isPlan(r))return false
 if(autoState?.config.aiOnly!==false&&r.ai!==true&&!relevant({title:r.title||'',body:r.body||''}))return false
 // Old imported videos may predate the automatic collector. Skip user text.
 if(!r.collectedAt&&!r.fromBiliIntro&&!r.caption&&(r.body||r.summary&&r.kind!=='作者简介'))return false
 return !!captionURL(r)
}
function checkedCaption(c){
 if(!c||!Object.hasOwn(captionOutcomes,c.status)||typeof c.status!=='string')return null
 const base={status:c.status,checkedAt:Date.now()}
 if(c.status!=='ready'){
  if(c.status==='weak'&&Number.isInteger(c.count)&&c.count>0&&c.count<=20000)
   return {...base,count:c.count,ai:c.ai===true,language:['中文','英文'].includes(c.language)?c.language:'其他语言'}
  return base
 }
 if(!Array.isArray(c.steps)||!c.steps.length||c.steps.length>6)return null
 const steps=[]
 for(const row of c.steps){
  const text=safeText(row?.text,110)
  if(!text||!Number.isFinite(row.at)||row.at<0||row.at>=604800||row.at<(steps.at(-1)?.at||0))return null
  steps.push({at:Math.floor(row.at),text})
 }
 const summary=safeText(c.summary,150)
 if(!summary)return null
 return {...base,summary,steps,method:safeText(c.method,160),ai:c.ai===true,
   language:['中文','英文'].includes(c.language)?c.language:'其他语言',
   count:Number.isInteger(c.count)&&c.count>0&&c.count<=20000?c.count:steps.length}
}
let captionTask=null,captionNext=0,captionError='',captionTimer
const retryVideos=new Set()
function captionQueue(rows){
 const priority=r=>r.collectedAt?0:r.starred?1:['视频与动画','图像生成','平面与品牌','设计工作流','界面与交互','三维与空间'].includes(getGroup(r))?2:3
 return rows.filter(r=>!r.caption||retryVideos.has(r.id)||r.caption.status==='expired'&&Date.now()-r.caption.checkedAt>86400000||r.caption.status==='retry'&&Date.now()-r.caption.checkedAt>1800000)
  .sort((a,b)=>priority(a)-priority(b)||(Date.parse(b.collectedAt||b.savedAt)||0)-(Date.parse(a.collectedAt||a.savedAt)||0))
}
function scheduleCaptions(ms=900){
 clearTimeout(captionTimer)
 if(captionOn())captionTimer=setTimeout(()=>requestCaptions(),ms)
}
function requestCaptions(retry=false){
 if(!captionOn()||!navigator.onLine||captionTask)return
 if(!(retry&&captionError&&captionError!=='limited')&&Date.now()<captionNext)return
 // Let the normal capture finish before using its newly confirmed rows.
 if(dirty||working||autoBatch){scheduleCaptions(3000);return}
 const list=captionQueue(state.items.filter(canCheckVideo)).slice(0,3)
 if(!list.length){if(captionError&&Date.now()>=captionNext){captionError='';repaintAuto()}return}
 const requested=new Map(list.map(r=>[captionURL(r),r.id]))
 const ticket=crypto.randomUUID()
 const timeout=setTimeout(()=>finishCaptions(ticket,{error:'network'}),180000)
 captionTask={ticket,requested,timeout}
 captionError=''
 sendAuto('captionScan',{urls:[...requested.keys()],ticket,retry})
 repaintAuto()
}
function finishCaptions(ticket,report){
 if(!captionTask||captionTask.ticket!==ticket)return
 const {requested,timeout}=captionTask
 clearTimeout(timeout)
 captionTask=null
 if(!captionOn())return
 const now=Date.now()
 captionError=Object.hasOwn(captionIssues,report?.error)?report.error:''
 captionNext=Math.min(now+3600000,Math.max(now+5000,Number(report?.until)||now+60000))
 let modified=false,meaningful=false
 for(const hit of (Array.isArray(report?.results)?report.results:[]).slice(0,3)){
  const id=requested.get(hit?.url)
  if(!id)continue
  requested.delete(hit.url)
  const row=one(id)
  if(!canCheckVideo(row)||captionURL(row)!==hit.url||captionReady(row))continue
  const next=checkedCaption(hit.caption)
  const desc=safeText(hit.description,2400)
  if(desc&&!row.body&&!row.summary&&(row.collectedAt||next&&next.status!=='ready')){
    row.body=desc
    if(!row.collectedAt)row.fromBiliIntro=true
    row.kind='摘录'
    reviewCapture(row)
    meaningful=meaningful||!!row.summary
    modified=true
  }
  if(!next)continue
  retryVideos.delete(id)
  row.caption=next
  if(next.status==='ready'){
    row.summary=next.summary
    row.points=next.steps.map(s=>s.text)
    // Distinct from a description excerpt so an older open desk cannot
    // recalculate these points from the description on every sync.
    row.kind='字幕提炼'
    meaningful=true
  }
  modified=true
 }
 if(modified){
   if(meaningful){delete state.editions[today()];delete state.history[today()]}
   persist()
   assess();makeBook()
 }
 repaintAuto()
 scheduleCaptions(captionNext-Date.now()+100)
}
function retryCaptions(){
 if(!captionOn()||captionTask)return
 for(const r of state.items)if(canCheckVideo(r)&&r.caption&&!captionReady(r)&&(!captionError||r.caption.status==='retry'))retryVideos.add(r.id)
 if(!captionError&&captionNext>Date.now())toast('已排入队列，将按原有间隔检查。')
 requestCaptions(true);repaintAuto()
}
setInterval(()=>{if(captionOn()&&!captionTask&&Date.now()>=captionNext)requestCaptions()},60000)
window.addEventListener('online',()=>scheduleCaptions())
function captionPanel(sw){
 const all=activeRows().filter(canCheckVideo), done=all.filter(captionReady).length
 const waiting=all.filter(r=>!r.caption||r.caption.status==='retry'||retryVideos.has(r.id)).length,miss=Math.max(0,all.length-done-waiting)
 const on=captionOn(),old=!!autoState&&!captionCapable()
 const issue=on&&captionIssues[captionError]
 const label=old?'更新扩展后启用':!autoState?'由电脑扩展处理':isLocal?'登录个人云空间后开始':
  !autoState.config.enabled||!autoState.config.sources.bili?'随 B 站采集暂停':!on?'已关闭':
  !navigator.onLine?'等待联网':issue?'等待恢复':captionTask?'正在查询字幕':waiting?'分批处理中':all.length?'本轮已完成':'等待新收藏'
 const note=old?'本机扩展版本较早。更新至 2.1.1 后，在扩展管理页点重新加载，再刷新拾知。':
  !autoState?'在已安装新版扩展的电脑上登录 B 站和拾知。字幕要点会同步到这里。':
  issue||'保持拾知和 B 站登录，工作台可留在后台。优先查新收藏，再查设计、图像和视频教程。只同步提炼结果，不保存完整字幕。'
 const retry=on&&!captionTask&&(issue&&captionError!=='limited'||!waiting&&miss>0)
 return '<section class="caption-console"><div class="cap-top"><div><h3>'+ic('Video',18)+'B 站字幕提炼</h3><small role="status">'+label+'</small></div>'+
   (captionCapable()?sw('captions','B 站字幕自动提炼',autoState.config.captions):'')+'</div>'+
   (all.length?'<div class="cap-stats"><span><b>'+done+'</b>已提炼</span><span><b>'+waiting+'</b>待检查</span><span><b>'+miss+'</b>未提炼</span></div><progress aria-label="字幕检查进度" max="'+all.length+'" value="'+(all.length-waiting)+'"></progress>':'')+
   '<p>'+esc(note)+'</p>'+(old?'<a href="./shizhi-collector.zip?v=211" download>下载新版扩展</a>':'')+
   (retry?btn('captionRetry',issue?'重试字幕':'复查未提炼的视频','RefreshCcw','textbtn','',14):'')+'</section>'
}
function captionSteps(r){
 const c=r.caption
 if(!captionReady(r)){
  const why=c&&((c.status==='weak'&&c.count?c.count+' 段 · ':'')+captionOutcomes[c.status])
  return why?'<small class="cap-hint">'+esc(why)+(r.summary?' · 依据简介整理':'')+'</small>':''
 }
 const url=captionURL(r)
 const stamp=step=>url?'<a href="'+esc(url+(url.includes('?')?'&':'?')+'t='+step.at)+'" target="_blank" rel="noopener noreferrer" aria-label="从 '+captionClock(step.at)+' 打开原视频">'+captionClock(step.at)+'</a>':'<span>'+captionClock(step.at)+'</span>'
 return '<section class="cap-notes"><div class="cap-source">'+ic('Video',15)+esc(c.language)+(c.ai?' AI 字幕':'字幕')+' · '+Number(c.count)+' 段'+(c.ai?' · 可能有识别误差':'')+'</div>'+
   (c.method?'<div class="cap-method"><strong>创作方法</strong>'+esc(c.method)+'</div>':'')+
   '<strong>核心操作</strong><ol>'+c.steps.map(s=>'<li>'+stamp(s)+'<span>'+esc(s.text)+'</span></li>').join('')+'</ol></section>'
}

// Re-evaluate only unedited machine excerpts. Keep the original description
// available in the detail view, outside the guide and assistant evidence.
const autoVideo=r=>r.source==='bili'&&(!!r.collectedAt||r.fromBiliIntro||captionReady(r))&&!r.captureFrozen&&!r.deleted&&(r.kind==='摘录'||r.kind==='字幕提炼'&&captionReady(r))&&!isPlan(r)
function videoExtract(row){
 const title=str(row.title)
 const body=str(row.body)
 const canonical=v=>v.normalize('NFKC').replace(/[\p{P}\p{S}\s]/gu,'').toLowerCase()
 const promo=/一键三连|点赞.{0,6}(收藏|转发|关注)|(?:评论区|置顶评论).{0,16}(查看|下载|领取|获取|自取|回复|链接|见)|(?:看|见|去|在|移步|戳|请到|查看|私信).{0,5}(?:评论区|置顶|主页)|(?:私信|扫码|进群|加群|找我).{0,9}(?:领|获取|咨询|回复)|^(?:支持一下|谢谢|感谢观看|关注我|求关注|求赞|欢迎关注|大家好|下期见|订阅频道|领取地址|下载地址|视频同款|资料链接|购买链接|交流群)|(?:震撼首发|零折腾|全网最|史上最强|彻底省去|最省额度)|follow me|subscribe to/i
 const credit=/^(?:本视频|本片|这段视频).{0,10}(?:录屏|配音|字幕|旁白).{0,8}(?:展示|演示|呈现)|^(?:说明|声明|注|提示|制作说明|特别说明)?\s*[：:]?\s*(?:此|本|该|这[段个条])?(?:视频|期视频|片|作品|内容).{0,18}(?:包含|含有|含|涉及|采用|使用|借助|由).{0,15}(?:辅助配音|AI配音|AI辅助|智能配音|AI生成|合成声音|AI合成|AI制作)|^(?:配音|录屏|拍摄|背景音乐|字幕|剪辑|封面|BGM|音效|旁白)\s*[：:]/i
 const parts=[], seen=new Set([canonical(title)])
 for(const piece of body.split(/\n+|(?<=[。！？；])|(?<=[.!?;])\s+/)){
  let s=piece.trim().replace(/^(?:[-•*>]+\s*|\d{1,2}[、.)）]\s+|第.{1,3}步[：:]\s*)/,'').trim()
  if(!s||promo.test(s)||credit.test(s)||/[:：？?]$|^【[^】]+】[。！!]*$|^(?:#\S+\s*)+$/.test(s))continue
  s=s.replace(/^(?:这期|本期|今天)(?:视频)?(?:直接|给大家|来)?(?:演示|分享|介绍|展示|教你|教大家)(?:一下)?(?:如何|怎么)?/,'')
     .replace(/(?:——|，)(?:甚至|你现在看到|记得|欢迎关注).*$/,'').trim()
     .replace(/，(?:隐私(?:绝对|完全|永远|不出)|绝无风险|保证成功|永久免费).*$/,'。')
  const key=canonical(s)
  if(key.length<7||seen.has(key)||!/\p{L}/u.test(key))continue
  seen.add(key);parts.push(s)
 }
 if(!parts.length)return {summary:'',points:[]}
 // Explanations frequently include a sequence of actions in one sentence.
 // Split only at a real lead-in followed by an explicit enumeration.
 const steps=parts[0].match(/^(.{7,75}?)[：:](.{15,240})$/u)
 if(steps&&/[、；]/.test(steps[2])&&!/，(?:否则|除非|但|不要|不能)/.test(steps[2])){
  const picks=steps[2].split(/、|，(?=最后|然后|接着|再将|再把)/).map(v=>v.trim()).filter(Boolean)
  if(picks.length>=2&&picks.length<=5&&picks.every(v=>canonical(v).length>=5)){
   return {summary:steps[1].trim()+'。',points:[...picks,...parts.slice(1)].slice(0,5)}
  }
 }
 if(parts.every(p=>p.length<=150)&&parts.length<=5){
  return {summary:parts[0],points:parts.slice(1)}
 }
 const {summary,points}=Digest.analyze({title,body:parts.join('\n')})
 return {summary,points}
}
function reviewCapture(row){
 if(!autoVideo(row))return false
 const {summary,points}=captionReady(row)?{summary:row.caption.summary,points:row.caption.steps.map(s=>s.text)}:videoExtract(row)
 const text=[row.title,summary,...points].join(' ')
 const next={summary,points}
 if(captionReady(row))next.kind='字幕提炼'
 if(/(?:\bmcp\b|本地文件|笔记库|双链笔记|Markdown|知识库)/i.test(row.title)&&
    !/影视|剪辑|分镜|动画|配音|转场|字幕|剪片|运镜/.test(row.title)){
   next.topic=/\bmcp\b/i.test(text)?'智能体':'效率工具'
   next.group=''
 }
 if(Object.keys(next).every(k=>JSON.stringify(next[k])===JSON.stringify(row[k])))return false
 Object.assign(row,next)
 return true
}
function reviewArrivals(){
 let changed=false
 for(const row of state.items)if(reviewCapture(row))changed=true
 if(changed){delete state.editions[today()];delete state.history[today()]}
 return changed
}
function applyCaptureGuide(g){
 if(g.kind!=='extract'||g.extraIDs.length!==1)return
 const row=g.refs.find(r=>r.id===g.extraIDs[0])
 if(!row||!autoVideo(row)||!row.summary)return
 // Keep all the author's actionable fragments in original order. Generic
 // scoring is for combining multiple sources, and can hide a short step.
 g.lead=row.summary
 if(captionReady(row)){
   g.additions=row.caption.steps.map(step=>[captionClock(step.at),step.text])
   if(row.caption.method)g.additions.unshift(['创作方法',row.caption.method])
   return
 }
 g.additions=row.points.map(p=>[g.additions.find(([,t])=>t===p)?.[0]||'要点',p])
}
const cleanEvidence=r=>autoVideo(r)?{...r,body:''}:r
function pendingExcerpt(r){
 if(!autoVideo(r))return r.body?'可用文字较少，暂不生成摘要。':'待补正文 · 目前只读到标题，暂不生成摘要。'
 if(!r.body)return r.caption?'待补正文 · 目前只有标题。':captionOn()?'待补正文 · 已安排后台检查字幕和简介。':'待补正文 · 电脑开启字幕提炼后自动检查。'
 return /[\p{L}\p{N}]/u.test(r.body)?'待补正文 · 简介缺少可提炼的内容，已保留原文。':'待补正文 · 视频没有可用简介。'
}

// This receiver lives inside the existing workbench. The extension never sees
// GitHub credentials. Only validated additions flow into the normal sync path.
let autoState=null, autoSource='', autoHandshake=false, autoBatch='', autoPing=0
function sendAuto(type,fields={}){
 if(window.top!==window||!location.origin||location.origin==='null')return
 window.postMessage({...fields,type,channel:'shizhi-desk-v1'},location.origin)
}
function wakeAuto(){
 if(!ready)return
 sendAuto('ready',{private:!isLocal})
 sendAuto('status')
 scheduleCaptions()
}
function repaintAuto(){
 if(view!=='collector'||!ready||modal.open)return
 const help=$('#auto-help')?.open
 const focus=document.activeElement?.closest?.('[data-auto-pref]')?.dataset.autoPref
 main.innerHTML=collectionPage()
 if(help&&$('#auto-help'))$('#auto-help').open=true
 if(focus)main.querySelectorAll('[data-auto-pref]').forEach(el=>{if(el.dataset.autoPref===focus)el.focus({preventScroll:true})})
}
function ingestAuto(items){
 const index=new Map(state.items.map(r=>[InboxIO.key(r),r]))
 const arrival=new Date().toISOString()
 let added=0,improved=0
 for(const row of items){
  const k=InboxIO.key(row), old=index.get(k)
  if(!k||old?.deleted||old?.visibility==='hide'||old&&isPlan(old))continue
  if(old){
   // Never overwrite a manual edit. Enrich an empty card or an unmodified
   // automatic excerpt when a longer, matching description is available.
   if(!row.body||old.body&&(!old.collectedAt||old.captureFrozen||(!row.body.startsWith(old.body)&&!(autoVideo(old)&&!old.summary))||row.body.length<=old.body.length))continue
   if(old.captureFrozen)continue
   const manual=old.summary&&(!old.collectedAt||old.kind!=='摘录')
   const next=normalize({...row,title:old.title||row.title,author:old.author||row.author,
    category:getGroup(old)==='其他'?'':getGroup(old),tags:old.tags,summary:manual?old.summary:''},old)
   if(manual)Object.assign(next,{summary:old.summary,points:old.points,kind:old.kind})
   if(old.reference)next.reference=old.reference
   if(old.shortTitle)next.shortTitle=old.shortTitle
   Object.assign(old,next,{collectedAt:arrival})
   reviewCapture(old)
   improved++
  }else{
   const fresh=normalize(row)
   fresh.collectedAt=arrival
   reviewCapture(fresh)
   state.items.push(fresh);index.set(k,fresh);added++
  }
 }
 if(added||improved){
  delete state.history[today()];delete state.editions[today()]
  persist()
  if(!modal.open&&document.activeElement?.id!=='start-brief')render()
  else if(!modal.open){
   assess();makeBook()
   document.activeElement?.addEventListener('blur',()=>setTimeout(()=>{if(!modal.open&&document.activeElement===document.body)render()},250),{once:true})
  }
  else{assess();makeBook()}
  if(!modal.open)toast('自动采集 · 新增 '+added+' 条'+(improved?'，补全 '+improved+' 条':''))
 }
}
async function handleAutoBatch(msg){
 if(isLocal||!ready||!msg.batchId||typeof msg.batchId!=='string'||msg.batchId.length>100||autoBatch)return
 autoBatch=msg.batchId
 let ok=false
 try{
  if(!Array.isArray(msg.items)||!msg.items.length||msg.items.length>12)return
  const items=msg.items.map(cleanCapture)
  if(items.some(r=>!r))return
  ingestAuto(items)
  scheduleCaptions(2400)
  // A suspended worker can send the same batch again. Only a clean, confirmed
  // cloud state can release these entries, never the local draft cache.
  for(let step=0;step<80;step++){
   if(working){await new Promise(resolve=>setTimeout(resolve,250));continue}
   if(!dirty){ok=true;break}
   if(!navigator.onLine)break
   await syncNow()
   if(tone==='error')break
  }
  if(ok){
   const keys=new Set(base.items.map(r=>InboxIO.key(r)))
   ok=items.every(r=>keys.has(InboxIO.key(r)))
  }
 }finally{
  sendAuto('ack',{batchId:msg.batchId,ok})
  autoBatch=''
 }
}
window.addEventListener('message',event=>{
 const m=event.data
 if(event.origin!==location.origin||event.source!==window||window!==window.top||m?.channel!=='shizhi-auto-v1')return
 if(m.type==='status'&&m.config?.sources&&typeof m.config.enabled==='boolean'){
  const before=JSON.stringify(autoState)
  autoState={config:m.config,pending:Math.max(0,+m.pending||0),version:str(m.version),issue:str(m.issue),lastSync:+m.lastSync||0}
  autoPing=Date.now()
  if(ready&&!autoHandshake){autoHandshake=true;sendAuto('ready',{private:!isLocal})}
  if(before!==JSON.stringify(autoState)){repaintAuto();scheduleCaptions()}
 }else if(m.type==='captionReport'){
  finishCaptions(m.ticket,m.report)
 }else if(m.type==='batch')handleAutoBatch(m).catch(()=>toast('暂未完成采集，扩展将自动重试。'))
})
matchMedia('(max-width:720px)').addEventListener('change',repaintAuto)
window.addEventListener('pageshow',wakeAuto)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wakeAuto()})
setInterval(()=>{
 if(document.hidden||view!=='collector')return
 if(autoState&&Date.now()-autoPing>35000){autoState=null;autoHandshake=false;repaintAuto()}
 sendAuto('status')
 scheduleCaptions()
},15000)

const autoLabels={xhs:'笔记详情页收藏',bili:'视频详情页确认收藏',x:'帖子加入书签',wx:'文章网页点「收进拾知」'}
function autoRows(){
 if(autoSource==='subtitles')return activeRows().filter(r=>captionReady(r)&&!isPlan(r)&&matchesQuery(r)).sort((a,b)=>b.caption.checkedAt-a.caption.checkedAt)
 return activeRows().filter(r=>r.collectedAt&&!isPlan(r)&&(!autoSource||r.source===autoSource)&&matchesQuery(r))
 .sort((a,b)=>Date.parse(b.collectedAt)-Date.parse(a.collectedAt))
}
function autoDate(v){
 const when=new Date(v)
 return Number.isFinite(when.getTime())?when.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):''
}
function collectionPage(){
 const c=autoState?.config,linked=!!c,on=!!c?.enabled, pending=autoState?.pending||0
 const rows=autoRows(),roster=activeRows().filter(r=>r.collectedAt&&!isPlan(r))
 const sw=(k,label,value)=>`<button class="intake-toggle" type="button" data-do="autoPref" data-auto-pref="${k}" data-key="${k}" role="switch" aria-checked="${!!value}" aria-label="${esc(label)}"><i></i></button>`
 const mobile=!linked&&matchMedia('(max-width:720px)').matches
 const mainButton=mobile?(isLocal?'<a href="?login&collector" class="dark">登录云空间</a>':btn('sync','立即同步','RefreshCcw','dark')):linked?(isLocal?`<a class="dark" href="?login&collector">${ic('CloudCheck')}登录云空间</a>`:
   btn('autoPref',on?'暂停采集':'开启自动采集',on?'Clock3':'Play','dark','data-key="enabled" data-auto-pref="enabled"')):
   `<a href="./shizhi-collector.zip?v=211" download class="dark">${ic('Download',17)}下载电脑扩展</a>`
 const desc=mobile?'电脑浏览器负责采集。手机登录同一云空间，就能看到摘要和手册。想补收手机上的收藏，请先在电脑绑定收藏页。':!linked?'安装电脑扩展后，网页上新收藏的 AI 内容会自动归类、摘出要点，合并到相关手册。':
   isLocal?'登录后，扩展会把队列里的收藏交给私人云空间整理。未登录时仅暂存在扩展里。':
   !on?'开启后，已选平台的收藏会在这台电脑上整理，再同步到私人云空间。':
   autoState.issue|| (pending?'等待云端确认。断网或登录过期时，内容会暂存在这台电脑。':
   '新收藏会在本机提取要点并归类。有足够内容时，相关做法会合并到创作手册。')
 const second=mobile?'':!linked?btn('autoRefresh','检测扩展','RefreshCcw','soft'):
   pending&&on&&!isLocal?btn('autoRetry','立即重试','RefreshCcw','soft'):isLocal?btn('autoPref',on?'暂停采集':'先采集到本机队列',on?'Clock3':'Inbox','soft','data-key="enabled" data-auto-pref="enabled"'):''
 const status=mobile?(isLocal?'本机体验空间':'个人云空间'):!linked?'此浏览器未连接扩展':!on?'已暂停':isLocal?'等待登录':pending?pending+' 条待同步':'已开启'
 const guide=`<details id="auto-help" ${!linked&&!mobile?'open':''}><summary>${ic('Monitor',17)}安装与跨设备补收${ic('ChevronDown',16)}</summary>
   <ol><li>电脑下载并解压扩展。在 Chrome 地址栏打开 <code>chrome://extensions/</code>，Edge 用 <code>edge://extensions/</code>。开启开发者模式，点「加载已解压的扩展程序」，选择含 manifest.json 的文件夹。</li>
   <li>刷新工作台和平台网页。在同一浏览器<a href="?login&collector">登录个人云空间</a>，回这里开启采集。自己的电脑可勾选「在这台设备保持登录」。</li>
   <li>如需补收手机收藏，在电脑打开自己的小红书或 B 站收藏页、X 书签页，点扩展里的「每小时检查此页」。每个平台可绑定一个页面，电脑浏览器运行且平台已登录时检查首屏内容。</li></ol>
   <p>微信 App 内收藏无法直接读取。请在电脑浏览器打开公众号文章，点「收进拾知」。B 站可在后台读取当前账号可用的字幕，按收藏链接的分集处理。没有字幕时保留简介，不下载音视频。平台改版或登录失效可能中断识别。</p>
   ${linked||mobile?'<a href="./shizhi-collector.zip?v=211" download>重新下载扩展</a>':''}</details>`
 const sources=Object.entries(autoLabels).map(([k,text])=>{
  const records=roster.filter(r=>r.source===k), latest=Math.max(0,...records.map(r=>Date.parse(r.collectedAt)))
  return `<div class="intake-source">${logo(k)}<div><b>${sourceNames[k]}</b><small>${text}</small></div>
    <div class="intake-total">${records.length?records.length+' 条':'暂无记录'}<small>${latest?autoDate(latest):''}</small></div>
    ${linked?sw(k,sourceNames[k],c.sources[k]):''}</div>`
 }).join('')
 const byRecord=new Map()
 for(const g of available())for(const id of g.extraIDs)if(!byRecord.has(id))byRecord.set(id,g)
 const summaryCount=rows.filter(r=>r.summary).length
 const sorted=[...rows.filter(r=>r.summary),...rows.filter(r=>!r.summary)]
 seq=sorted.map(r=>r.id)
 const cards=sorted.slice(0,nShown).map(r=>{
   const g=byRecord.get(r.id), k=keyId(r.id)
   const quick=g?btn('lesson','阅读手册','BookOpen','textbtn',keyId(g.id),15):
    r.summary&&canRecommend(r)?btn('assistant','用它做方案','Sparkles','textbtn',k,15):''
   return `<article class="intake-item"><div>${logo(r.source)}${esc(sourceNames[r.source])} · ${autoDate(r.collectedAt||r.caption?.checkedAt||r.savedAt)}<span>${esc(getGroup(r))}</span></div>
     <h3>${btn('open',esc(label(r)),'','',k)}</h3><p>${esc(r.summary||pendingExcerpt(r))}</p>
     ${captionSteps(r)}
     ${autoVideo(r)&&!captionReady(r)&&r.points?.length?'<ul class="intake-points">'+r.points.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul>':''}
     <footer>${btn('open','查看收藏','ArrowUpRight','textbtn',k,15)}${quick}</footer></article>`
 }).join('')
 const capCount=activeRows().filter(captionReady).length
 const tabs=['',...Object.keys(autoLabels),...(capCount||autoSource==='subtitles'?['subtitles']:[])].map(k=>btn('autoFilter',k==='subtitles'?'字幕提炼 '+capCount:k?sourceNames[k]:'全部','',autoSource===k?'active':'','data-key="'+k+'" aria-pressed="'+(k===autoSource)+'"')).join('')
 return `<div class="intake${mobile?' is-reader':''}">
   <div class="sectionbar"><h2>自动采集中心</h2><span class="intake-light ${on&&!isLocal&&!pending?'is-on':''}">${status}</span></div>
   <section class="intake-hero"><div>
     <h3>${mobile?'在手机看摘要':!linked?'照常收藏，拾知来整理。':isLocal?'连接你的私人收藏':!on?'选择来源，开始采集':pending?'正在同步 '+pending+' 条收藏':'正在接收新收藏'}</h3>
     <p>${esc(desc)}</p><div class="intake-actions">${mainButton}${second}</div>
     ${linked?'<small>扩展 '+esc(autoState.version)+(autoState.lastSync?' · 最近同步 '+autoDate(autoState.lastSync):'')+'</small>':''}
   </div></section>
   ${guide}
   <div class="intake-columns">
   <section class="intake-config"><h3>采集来源</h3>${sources}
    ${linked?`<div class="intake-options">${[['aiOnly','只收 AI 相关内容','按标题和正文关键词筛选，可能漏掉没有明显关键词的收藏。'],['lists','收藏页补收','只读可确认属于本人的页面，也会收录当前屏幕上以前的收藏。'],['autoOpen','自动打开工作台','有待同步内容时，允许在后台打开拾知标签页。']].map(([key,label,note])=>`<div><div><b>${label}</b><small>${note}</small></div>${sw(key,label,c[key])}</div>`).join('')}</div>`:''}
    ${captionPanel(sw)}
    <p class="intake-safe">${ic('ShieldCheck',17)}扩展不会保存 GitHub 令牌。云端大模型只在你核对片段并确认后调用。</p></section>
   <section class="intake-results"><h3>${autoSource==='subtitles'?'字幕提炼':'最近收录'} <small>${rows.length}${rows.length?' · 已提炼 '+summaryCount+' · 待补正文 '+(rows.length-summaryCount):''}</small></h3>
    <div class="filters">${tabs}</div>
    ${cards||`<div class="intake-blank">${ic('Inbox',30)}<b>${query||autoSource?'没有匹配的采集记录':isLocal?'登录后查看私人采集记录':'新收藏会出现在这里'}</b>
     <p>${query||autoSource?'试试其他来源或关键词。':isLocal?'手机和电脑登录同一云空间，即可共享整理结果。':'有正文的收藏会显示摘要。内容过时后，可在「时效管理」里复核。'}</p>
     ${isLocal?'<a href="?login&collector">登录云空间</a>':btn('nav','查看灵感收藏','LibraryBig','textbtn','data-key="all"',16)}</div>`}
    ${rows.length>nShown?btn('moreRows','加载更多','ChevronDown','soft load'):''}
   </section></div></div>`
}
function changeAuto(key){
 if(!autoState)return
 const c=autoState.config
 const change=Object.hasOwn(autoLabels,key)?{sources:{[key]:!c.sources[key]}}:{[key]:!c[key]}
 sendAuto('settings',{config:change})
}


function drawTop(){
 topbar.innerHTML=ib('menu','展开或收起侧栏','PanelLeft','','20','menu-toggle')+`<div class="find">${ic('Search',18)}<input id="q" type="search" aria-label="搜索" autocomplete="off"><button type="button" class="opensearch" data-do="finder" aria-label="全局搜索" title="搜索手册、课堂、收藏和方案"><span>全局</span><kbd>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd></button></div><div class="grow"></div>`+
 (isLocal?btn('login','<span>登录云空间</span>','CloudCheck','cloudgate','aria-label="登录云空间"',18):btn('sync','','','syncbtn','data-cloud aria-live="polite"'))+
 btn('export','<span>导出</span>','Download','plain top-export','aria-label="导出" title="导出当前页面"',18)+
 btn('assistant','<span>拾知助手</span>','Sparkles','ask','aria-label="拾知助手"',18)+btn('add','<span>添加收藏</span>','Plus','primary','aria-label="添加收藏"',18)
 $('#q').value=query
}
function renderSidebar(){
 assess();makeBook()
 const items=activeRows(),nav=(key,name,icon,num)=>`<button data-do="nav" data-key="${esc(key)}" class="navitem ${(view===key||view==='guide'&&bookGroup===key)?'on':''}">${icon}<span>${esc(name)}</span>${num!==undefined?'<small>'+num+'</small>':''}</button>`
 side.innerHTML=`<div class="brand"><svg width="32" height="34" viewBox="0 0 36 36" aria-hidden="true"><path fill="#ff8750" d="M3 8.5Q3 7 4.8 7.8L18 14v19L4.6 26.3A3 3 0 0 1 3 23.6Z"/><path fill="#f45221" d="M33 8.5Q33 7 31.2 7.8L18 14v19l13.4-6.7a3 3 0 0 0 1.6-2.7Z"/><path fill="#ff6327" d="M7 5.2 16 1a4 4 0 0 1 3.4 0L29 5.2l-11 5.2Z"/><path fill="white" d="m24 11.2 4-1.9v11l-2-1-2 3Z"/></svg><b>拾知</b><span class="brandline"></span><span>AI 工作台</span>${ib('menu','关闭侧栏','X','','18','mobile-close')}</div>
 <div class="navscroll"><nav aria-label="工作台">
 ${nav('today','今日工作台',ic('LayoutGrid',19))}${nav('guide','创作手册',ic('BookOpen',19),available().length)}
 ${nav('classroom','动态课堂',ic('ListVideo',19),available().filter(g=>g.steps.length).length)}
 ${nav('plans','我的方案',ic('WandSparkles'),items.filter(isPlan).length)}
 ${nav('all','灵感收藏',ic('LibraryBig',19),items.length)}
 ${nav('star','我的星标',ic('Star',19),items.filter(x=>x.starred).length+available().filter(g=>g.starred).length)}
 ${nav('topics','能力地图',ic('Layers3',19))}
 ${nav('collector','自动采集',ic('Inbox',19))}
 ${nav('aging','时效管理',ic('CalendarClock',19),listed().length-items.length)}
 </nav><section><h4>内容来源</h4>${Object.entries(sourceNames).map(([k,v])=>{let count=items.filter(r=>r.source===k).length;return k==='other'&&!count?'':nav(k,v,logo(k),count)}).join('')}</section>
 <section class="shortcuts"><h4>快捷操作</h4>
 ${btn('backup','备份数据','HardDrive','navitem')}
 <a class="navitem" href="./about/" target="_blank" rel="noopener">${ic('Info')}关于拾知${ic('ArrowUpRight',14)}</a></section></div>
 <footer><button data-do="prefs" class="profile"><span class="avatar"></span><span><b>${esc(prefs().name||'我的工作台')}</b><small>${isLocal?'示例内容 · 存在本机':'个人云空间'}</small></span>${ic('Settings',18)}</button></footer>`
}
const distinct=a=>[...new Set(a)]
const grid=()=>prefs().layout==='grid'
const toolbar=()=>`<div class="toolbar">${view==='today'&&!query?btn('prefs','<span>简报偏好</span>','SlidersHorizontal','plain','title="简报偏好" aria-label="简报偏好"',16):''}<div class="switch">${ib('list','列表视图','List','',17,!grid()?'selected':'')}${ib('grid','网格视图','LayoutGrid','',16,grid()?'selected':'')}</div></div>`
function meta(r){
 return `<div class="meta">${logo(r.source)}<span>${sourceNames[r.source]}</span>${r.author?'<i></i><span class="author">'+esc(r.author)+'</span>':''}<i></i><span>${dateSaved(r)}</span></div>`
}
function article(r){
 const artId=tileArt(r.guideId?guideById(r.guideId)||r:r), taglist=distinct([getGroup(r),...r.tags.filter(t=>t!=='AI'&&t!==getGroup(r))]).slice(0,3)
 return `<article class="row ${r.read?'read':''}" data-do="${isPlan(r)&&view==='plans'?'resumePlan':'open'}" ${keyId(r.id)}>
 <div class="thumb pic" style="background:${coverCSS(artId)}">${r.duration?`<span>${ic('Play',10)}${esc(r.duration)}</span>`:''}</div>
 <div class="rowtext"><div class="rowhead">${meta(r)}<div class="rowactions">${ib('star',r.starred?'取消星标':'加星标','Star',keyId(r.id),18,r.starred?'gold':'')}${ib('more','更多操作','Ellipsis',keyId(r.id),19)}</div></div>
 <h3><button data-do="${isPlan(r)&&view==='plans'?'resumePlan':'open'}" ${keyId(r.id)}>${esc(label(r))}</button>${r.read?ic('CircleCheck',15,'done'):''}</h3>
 ${r.summary?`<p>${esc(r.summary)}</p>`:''}
 <div class="chips">${timeBadge(r)}${taglist.map((tag,i)=>btn(i?'tag':'nav',esc(tag),'','chip','data-key="'+esc(tag)+'"')).join('')}${!r.summary?btn('edit','待补充','','chip pending',keyId(r.id)):''}</div>
 ${view==='aging'?timeControls(r,true):''}</div></article>`
}
function sectionList(rows){
 seq=rows.map(r=>r.id)
 const managing=view==='aging'
 const title=managing?'时效管理':query?'搜索结果':({all:'灵感收藏',plans:'我的方案',star:'我的星标',trash:'回收站',...sourceNames}[view]||view)
 let html=`<div class="sectionbar"><h2>${esc(title)}${managing?'':'<span>'+rows.length+'</span>'}</h2>${toolbar()}</div>`

 if(!managing&&query&&view==='all'){
  let hits=Studio.search(available(),query,SEED.areas)
  if(hits.length)html+='<div class="crossmatch">'+btn('guideSearch','查看创作方法 · '+esc(hits[0].title),'BookOpen','textbtn')+'</div>'
 }
 if(view==='star'){
  const starred=Studio.search(available().filter(g=>g.starred),query,SEED.areas)
  if(starred.length){
   html='<div class="sectionbar"><h2>常用方法<span>'+starred.length+'</span></h2>'+btn('starExport','导出常用方法','Download','plain')+'</div>'+guideList(starred)+(rows.length?html:'')
   if(!rows.length)return html
  }
 }
 if(managing)html+=manageHeader()
 else if(query){
  const count=view==='all'?listed().filter(r=>!visible(r)&&matchesQuery(r)).length:0
  if(count)html+=btn('seeHidden','另有 '+count+' 条匹配的已隐藏收藏','Archive','textbtn search-hidden')
 }
 if(['all','bili'].includes(view)){
  let contents=activeRows().filter(r=>view==='all'||r.source==='bili')
  const folders=distinct(contents.map(r=>r.folder).filter(Boolean))
  html+='<div class="catalog"><select aria-label="按主题筛选" id="category">'+opt('','全部主题',category)+categories.map(g=>opt(g,g,category)).join('')+'</select>'+(folders.length?'<select aria-label="按原收藏夹筛选" id="folder">'+opt('','原收藏夹',folder)+folders.map(f=>opt(f,f,folder)).join('')+'</select>':'')+'<span>当前结果有 '+rows.filter(r=>r.summary).length+' 条摘要</span></div>'
 }
 if(managing&&!rows.length)return html+manageEmpty()
 if(!query&&view==='all'&&listed().length>activeRows().length)html+=btn('seeHidden','已隐藏 '+(listed().length-activeRows().length)+' 条 · 查看时效管理','CalendarClock','textbtn search-hidden')
 if(!managing)html+=`<div class="filters">${['全部','未读','已读','有摘要','待补充','有笔记'].map(f=>btn('filter',f,'',filter===f?'active':'','data-key="'+f+'"')).join('')}<select aria-label="排序" id="sort">${['最近收藏','最早收藏','标题排序'].map(f=>'<option '+(f===sort?'selected':'')+'>'+f+'</option>').join('')}</select></div>`
 if(!rows.length)return html+empty()
 return html+`<div class="feed ${grid()?'grid':''}">${rows.slice(0,nShown).map(article).join('')}</div>`+(rows.length>nShown?btn('moreRows','加载更多 · 还有 '+(rows.length-nShown)+' 条','ChevronDown','load soft'):'')
}
function empty(){
 const src=sourceNames[view],emptyText=query?'换个关键词，或搜索作者和标签。':filter!=='全部'||category||folder?'试试其他筛选条件。':view==='star'?'点收藏旁的星标，方便以后回来找。':src?'可以粘贴'+src+'的分享文字、链接、正文或导入收藏文件。':'可以添加新收藏，或查看其他主题。'
 return `<section class="empty">${ic('Inbox',36)}<h3>${query?'没有匹配的收藏':'这里还没有收藏'}</h3><p>${esc(emptyText)}</p>${filter!=='全部'||query||category||folder?btn('nav','原始收藏','','soft','data-key="all"'):btn('add','添加收藏','Plus','primary')}</section>`
}
function matchesQuery(r){
 if(!query.trim())return true
 const hay=[r.title,r.shortTitle,r.author,r.summary,r.body,r.points?.join(" "),r.caption?.method,r.note,r.url,r.folder,r.group,r.topic,...r.tags,sourceNames[r.source],statusOf(r).category,statusOf(r).label].join(' ').toLowerCase()
 return query.trim().toLowerCase().split(/\s+/).every(k=>hay.includes(k))
}
function libraryRows(){
 if(view==='collector')return autoRows()
 if(view==='aging')return listed().filter(r=>statusOf(r).status===ageTab&&matchesQuery(r)).sort((a,b)=>Number(!!b.visibility)-Number(!!a.visibility)||new Date(b.savedAt)-new Date(a.savedAt))
 let items=activeRows().filter(r=>{
  if(view==='plans'&&!isPlan(r))return false
  if(query&&!matchesQuery(r))return false
  if(view==='plans'?false:view==='star'?!r.starred:view!=='all'&&view!==r.source&&view!==getGroup(r))return false
  if(folder&&r.folder!==folder||category&&getGroup(r)!==category)return false
  return filter==='全部'||filter==='已读'&&r.read||filter==='未读'&&!r.read||filter==='有摘要'&&r.summary||filter==='待补充'&&!r.summary||filter==='有笔记'&&r.note
 })
 return items.sort((a,b)=>sort==='标题排序'?label(a).localeCompare(label(b),'zh-CN'):(new Date(b.savedAt)-new Date(a.savedAt))*(sort==='最早收藏'?-1:1))
}
function trends(data) {
 const current=today().slice(0,7)
 const month=data.filter(r=>!r.approx&&iso(new Date(r.savedAt)).slice(0,7)===current)
 const byTopic=list=>categories.map(k=>[k,list.filter(r=>getGroup(r)===k).length]).filter(t=>t[1]).sort((a,b)=>b[1]-a[1])
 const a=byTopic(data), b=byTopic(month), name=t=>t.slice(0,2).map(([k])=>k).join('、')
 if(!a.length)return ''
 const side=(label,nums,total)=>`<div><div class="trendtitle"><b>${label}</b><span>${total} 条</span></div>${nums.length?nums.slice(0,3).map(([k,n])=>`<button data-do="nav" data-key="${k}" title="查看全部${k}收藏"><span>${k}</span><i><em style="width:${n/nums[0][1]*100}%;background:${color[groups.indexOf(k)]||'#7e91a5'}"></em></i><b>${n}</b></button>`).join(''):'<p>本月暂无新增收藏。</p>'}</div>`
 const text=b.length&&name(a)!==name(b)?'本月新增主要集中在'+name(b)+'，可见收藏中较多的是'+name(a)+'。':'你收藏最多的主题是'+name(a)+'。'
 return `<div class="trends"><h3>${text}</h3><div class="trendline">${side('可见收藏',a,data.length)}${side(parseInt(current.slice(5),10)+' 月新增',b,month.length)}</div>
 <div class="tiny">共 ${data.filter(r=>r.summary).length} 条有摘要，${data.filter(r=>!r.summary).length} 条待补充。主题根据标题、标签或正文整理，点击条形可查看该主题的全部收藏。</div></div>`
}

function topicsView(){
 const paths=SEED.areas.map(a=>areaView(a)).join('')
 return '<div class="sectionbar"><h2>能力地图</h2></div><p class="intro">从手上的问题开始，比较可选的做法。点具体问题，直接读解决方法。</p><div class="topicgrid">'+paths+'</div><details class="trenddetails"><summary>看看原始收藏的主题分布</summary>'+trends(activeRows())+'</details>'
}
function render(){
 renderSidebar()
 drawPocket()
 paintSync()
 let mode=bookMode()
 $('.top-export span').textContent=view==='topics'&&!query?'导出手册':mode?(query?'导出方法':view==='today'?'导出简报':'导出手册'):(filter!=='全部'||folder||category||query||!['all','topics'].includes(view))?'导出结果':'导出收藏'
 $('#q').value=query
 $('#q').placeholder=view==='plans'?'搜索方案':view==='classroom'?'搜索讲解':view==='aging'?'搜索时效管理中的收藏':mode||view==='topics'?(innerWidth<560?'搜索方法':'搜索创作方法、工具或主题'):'搜索收藏、作者、标签'
 if(innerWidth<375)$('#q').placeholder='搜索'
 $('#q').setAttribute('aria-label',$('#q').placeholder)
 main.dataset.view=view
 main.classList.toggle('managing',view==='aging')
 if(view==='collector')main.innerHTML=collectionPage()
 else if(mode)main.innerHTML=bookPage()
 else if(!query&&view==='topics')main.innerHTML=topicsView()
 else if(view==='plans')main.innerHTML=projectPage(libraryRows())
 else main.innerHTML=sectionList(libraryRows())
 if(volatile)main.insertAdjacentHTML('afterbegin','<div class="notice">浏览器暂时无法保存，更改后请导出备份。</div>')
}
function navigate(k,term=''){
 autoSource='';if(k==='collector')wakeAuto()
 slideId='';homeTopic='';bookFilter='全部';bookGroup='';planFilter='全部';planOrder='最近更新';returnScroll=0
 if(document.body.classList.contains('menu-open'))updateTray(false)
 if(k==='aging')ageTab=term||listed().some(r=>!visible(r))?'hidden':'check'
 view=k;folder='';category='';filter='全部';query=term;nShown=36;sort='最近收藏';document.body.classList.remove('menu-open');window.scrollTo(0,0);render()
}
function show(title,html,cl=''){
 if(document.body.classList.contains('menu-open'))updateTray(false)
 clearReview();stopPlayer()
 modal.className=cl
 modal.innerHTML=`<div class="dialoghead"><h2 id="dt">${cl==='planner'?ic('Sparkles',20):''}${esc(title)}</h2>${cl==='planner'?agentSteps():''}${ib('close','关闭','X')}</div>`+html
 modal.setAttribute('aria-labelledby','dt')
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function close(){modal.close();active=null}
function detail(id){
 const r=one(id); if(!r)return
 active=id
 let idx=seq.indexOf(id),next=idx>=0&&idx<seq.length-1?seq[idx+1]:null
 const related=activeRows().filter(t=>t.id!==id&&getGroup(t)===getGroup(r)).map(t=>({t,w:t.tags.filter(s=>s!=='AI'&&r.tags.includes(s)).length*3+(t.summary?1:0)})).sort((a,b)=>b.w-a.w).slice(0,3).map(v=>v.t)
 const suggestion=SEED.paths.flatMap(path=>path.steps).find(s=>s.url===r.url)?.task
 const methods=available().filter(g=>g.refs.some(t=>t.id===id))
 const suggested=!methods.length&&canRecommend(r)?Studio.search(available(),r.title,SEED.areas).slice(0,2):[]
 const ext=(url,text)=>web(url)?`<a class="out" target="_blank" rel="noopener noreferrer" href="${esc(web(url))}">${esc(text)} ${ic('ExternalLink',16)}</a>`:''
 show(idx>=0?'阅读 '+(idx+1)+' / '+seq.length:'收藏详情',`
 <div class="dialogbody reading">${returnPlan?btn('planBack','返回创作方案','ArrowLeft','textbtn'):''}${meta(r)}
 <h1>${esc(label(r))}</h1>
 <div class="detail-actions">${!isPlan(r)&&canRecommend(r)&&(cleanEvidence(r).body||r.summary)?btn('assistant','用这条做方案','Sparkles','soft',keyId(id),15):''}${isPlan(r)?btn('resumePlan','继续创作','Sparkles','soft',keyId(id)):''}${ext(r.url,r.source==='bili'?'打开原视频'+(r.duration?' · '+r.duration:''):'打开原文')}${ib('star',r.starred?'取消星标':'加星标','Star',keyId(id),19,r.starred?'gold':'')}${ib('edit','编辑收藏','Pencil',keyId(id))}${ib('remove','移到回收站','Trash2',keyId(id))}</div>
 ${r.shortTitle?`<p class="original">原标题　${esc(r.title)}</p>`:''}
 <div class="detailchips">${timeBadge(r)}${[getGroup(r),...r.tags,r.folder].filter(Boolean).map(t=>'<span class="chip">'+esc(t)+'</span>').join('')}</div>
 ${timeControls(r)}
 <div class="summarybox"><h3>${ic('Sparkles',17)}${captionReady(r)?'字幕提炼':r.kind==='作者简介'?'作者简介摘要':r.kind==='手动'?'收藏摘要':r.summary?'正文摘录':'待补充正文'}</h3>
 <p>${esc(r.summary||(autoVideo(r)?pendingExcerpt(r):'这条收藏只有标题或链接。添加文章、视频简介或字幕后，即可提取摘要。'))}</p>
 ${!r.summary?btn('edit','补充正文','Plus','textbtn',keyId(id)):''}
 </div>
 ${methods.length?'<div class="related"><h3>关联的创作方法</h3>'+methods.map(g=>btn('lesson',esc(g.title),'ChevronRight','',keyId(g.id))).join('')+'</div>':''}
 ${suggested.length?'<div class="related"><h3>按标题匹配的相关方法</h3>'+suggested.map(g=>btn('lesson',esc(g.title),'ChevronRight','',keyId(g.id))).join('')+'</div>':''}
 ${captionSteps(r)}
 ${!captionReady(r)&&r.points?.length?`<h3>${r.kind==='作者简介'?'试做建议':'更多要点'}</h3><ul>${r.points.map(p=>'<li>'+esc(p)+'</li>').join('')}</ul>`:''}
 ${r.reference?ext(r.reference[1],r.reference[0]):''}
 ${suggestion?`<h3>主题练习</h3><p>${esc(suggestion)}</p>`:''}
 ${r.body?`<details><summary>查看正文</summary><p class="raw">${esc(r.body)}</p></details>`:''}
 <label class="field note">我的笔记<textarea id="note" maxlength="60000" placeholder="记录灵感、想试的工具或下一步…">${esc(r.note)}</textarea></label>
 <div class="tiny" id="noteSaved" data-cloud-note>${esc(lastFailure||statusText)}</div>
 ${related.length?'<div class="related"><h3>同主题收藏</h3>'+related.map(t=>btn('open',esc(label(t)),'ChevronRight','','data-path="1" '+keyId(t.id),14)).join('')+'</div>':''}
 </div>
 <div class="dialogfoot">${btn('read',r.read?'标为未读':'标为已读',r.read?'RotateCcw':'CircleCheck','soft',keyId(id))}<div class="grow"></div>${idx>0?ib('open','上一篇','ChevronLeft',keyId(seq[idx-1])):''}${next?btn('open','下一篇','','dark',keyId(next)):btn('close','完成阅读','Check','dark')}</div>`,'drawer')
}
function changeItem(id,key){
 let r=one(id);if(!r)return
 const prior=statusOf(r).status
 r[key]=!r[key];persist();render()
 if(prior!==statusOf(r).status&&statusOf(r).status==='hidden')toast('已按时效规则隐藏，可在「时效管理」恢复')
 if(active===id&&modal.open){let y=modal.scrollTop;detail(id);modal.scrollTop=y}
}
const opt=(v,t,chosen)=>'<option value="'+esc(v)+'" '+(v===chosen?'selected':'')+'>'+esc(t)+'</option>'
function edit(id){
 let r=one(id)||{}
 active=null
 show(id?'编辑收藏':'手动添加',`<form id="editor" data-id="${esc(id)}"><div class="dialogbody fields">
 <label class="field">标题<input name="title" maxlength="500" value="${esc(r.title)}" placeholder="可根据正文自动填写"></label>
 <label class="field">原文链接<input name="url" type="url" value="${esc(r.url)}" placeholder="https://"></label>
 <div class="fields pair"><label class="field">来源<select name="source">${opt('','根据链接识别',r.source)}${Object.entries(sourceNames).map(([k,v])=>opt(k,v,r.source)).join('')}</select></label>
 <label class="field">作者<input name="author" maxlength="160" value="${esc(r.author)}"></label></div>
 <label class="field">正文、简介或字幕<textarea name="body" rows="6" placeholder="保存时会在本地摘取重要句子">${esc(r.body)}</textarea></label>
 <div class="fields pair"><label class="field">主题<select name="category">${opt('','自动归类',getGroup(r))}${categories.map(g=>opt(g,g,getGroup(r)==='其他'&&!r.summary?'':getGroup(r))).join('')}</select></label>
 <label class="field">标签<input name="tags" value="${esc(r.tags?.join('，'))}" placeholder="用逗号分隔"></label></div>
 <label class="field">摘要<textarea name="summary" rows="3" placeholder="可选，留空则根据正文提取">${esc(r.summary)}</textarea></label>
 ${id?'<small>修改正文时，未改动的摘要会重新提取。</small>':''}</div>
 <div class="dialogfoot">${btn('close','取消','','soft')}<button type="submit" class="primary">保存收藏</button></div></form>`)
}
const str=x=>typeof x==='string'?x.trim():''
const safeTags=tags=>Array.isArray(tags)?distinct(tags.map(str).filter(Boolean)).slice(0,10):[]
function normalize(raw,old={},backup=false){
 const url=web(raw.url),body=str(raw.body)
 const seedText=body||str(raw.summary)
 let title=str(raw.title)
 if(!title||title===body&&raw.source==='x'){
   const firstLine=seedText.split(/[。！？\n]/)[0].trim()
   title=firstLine&&firstLine!==seedText?firstLine.slice(0,44):seedText.length>30?seedText.slice(0,27)+'…':seedText?'摘录 · '+seedText.slice(0,18):''
 }
 let summary=str(raw.summary)
 const changedBody=body!==(old.body||'')
 if(changedBody&&summary===old.summary)summary=''
 let input={title,url,source:Object.hasOwn(sourceNames,raw.source)?raw.source:InboxIO.sourceFor(url),author:str(raw.author),body,tags:safeTags(raw.tags),summary}
 let d=Digest.analyze(input)
 const g=categories.includes(raw.category)?raw.category:infer(input,d)
 let same=old.id&&old.summary===summary&&!changedBody&&old.title===title
 let result={...old,...input,topic:groups.includes(g)?'图像与视频':g,group:groups.includes(g)?g:'',tags:input.tags.length?input.tags:d.tags,ai:d.ai,summary:summary||d.summary,kind:same?old.kind:summary?'手动':'摘录',points:same?old.points:summary?[]:d.points,id:old.id||crypto.randomUUID(),savedAt:old.savedAt||(Number.isFinite(Date.parse(raw.savedAt))?new Date(raw.savedAt).toISOString():new Date().toISOString())}
 if(!same){delete result.shortTitle;delete result.reference}
 if(backup){
  if(typeof raw.collectedAt==='string'&&Number.isFinite(Date.parse(raw.collectedAt))){result.collectedAt=new Date(raw.collectedAt).toISOString();result.captureFrozen=raw.captureFrozen===true}
  if(raw.captureFrozen===true)result.captureFrozen=true
  if(raw.fromBiliIntro===true)result.fromBiliIntro=true
  if(raw.caption&&captionURL(result)){
    const c=checkedCaption(raw.caption)
    if(c)result.caption={...c,checkedAt:Number.isSafeInteger(raw.caption.checkedAt)?raw.caption.checkedAt:c.checkedAt}
  }
  if(isPlan(raw))result.plan=structuredClone(raw.plan)
  if(['keep','hide'].includes(raw.visibility))result.visibility=raw.visibility
  for(let key of ['shortTitle','note','folder','duration'])result[key]=str(raw[key])
  for(let key of ['starred','read','approx','deleted'])result[key]=raw[key]===true
  result.points=safeTags(raw.points);result.kind=captionReady(result)&&raw.kind==='字幕提炼'?'字幕提炼':['作者简介','手动','摘录'].includes(raw.kind)?raw.kind:'手动'
  if(Array.isArray(raw.reference)&&web(raw.reference[1]))result.reference=[str(raw.reference[0]),web(raw.reference[1])]
 }
 return result
}
function updated(){delete state.history[today()];delete state.editions[today()];persist();render()}
function saveForm(form){
 const raw=Object.fromEntries(new FormData(form)),id=form.dataset.id,old=one(id)
 if(![raw.title,raw.body,raw.summary,web(raw.url)].some(str)){toast('请填写标题、有效链接或正文');return}
 raw.tags=raw.tags.split(/[，,、]/)
 const rec=normalize(raw,old)
 if(old?.collectedAt||old?.caption||old?.fromBiliIntro||old?.source==='bili')rec.captureFrozen=true
 if(old?.caption&&(old.url!==rec.url||old.summary!==rec.summary||old.body!==rec.body))delete rec.caption
 const same=state.items.find(r=>r.id!==id&&InboxIO.key(r)===InboxIO.key(rec))
 if(same){toast(same.deleted?'回收站已有这条收藏，请恢复':'已收藏这条内容，请编辑已有记录');return}
 if(old){if(old.caption&&!rec.caption)delete old.caption;Object.assign(old,rec)}else state.items.unshift(rec)
 close();date=today();delete state.editions[date];slideId='';updated();if(!old){const integrated=available().find(g=>g.extraIDs.includes(rec.id));navigate(integrated?'guide':'all');if(integrated)readLesson(integrated.id)}
 toast(!visible(rec)?'已保存，按时效规则移入「已隐藏」':rec.summary?'已保存收藏和摘要':'已保存，补充正文后可提取摘要')
}
function add(text=''){
 active=null
 show('添加收藏',`<div class="dialogbody fields"><div class="choice">${btn('add','粘贴导入','ClipboardPaste','selected')}${btn('edit','手动填写','Pencil')}</div>
 <label class="field">分享文字、链接或正文<textarea id="paste" rows="7" autofocus placeholder="粘贴小红书笔记、B 站简介、公众号正文、X 帖子或采集助手复制的内容。多篇正文之间用单独一行 --- 分隔。">${esc(text)}</textarea></label>
 <label id="filebox">${ic('FileUp',23)}<b>导入收藏或旧版备份</b><small>JSON、CSV、TSV、TXT、Markdown、HTML 书签</small><input type="file" id="upload" accept=".json,.csv,.tsv,.txt,.md,.html,.htm" multiple></label>
 <small>${isLocal?'本机体验空间只保存在当前浏览器。如需多端同步，请先登录云空间再添加收藏。':'正文在浏览器内归并、去重。收藏同步到私人云空间。也可在此上传旧版 JSON 备份。'}</small>
 <div>${btn('autoSetup','以后自动收录新收藏','Inbox','textbtn')}<small>安装电脑扩展后，无需重复粘贴。</small></div>
 </div><div class="dialogfoot">${btn('close','取消','','soft')}${btn('preview','预览导入','','primary')}</div>`)
}
let staged=[],restore=null
async function files(list){
 try{const batches=[];for(const file of list)batches.push({text:await file.text(),name:file.name});preview(batches)}catch{toast('读取文件失败，请确认文件格式和权限')}
}
function preview(batch){
 restore=null;staged=[]
 if(batch.length===1){
  try{let obj=JSON.parse(batch[0].text);if(obj.format==='shizhi-1'&&Array.isArray(obj.items)&&obj.items.every(x=>x&&typeof x==='object'))restore=obj}catch{}
 }
 if(restore){
  show('导入拾知备份',`<div class="dialogbody"><p>备份含 ${restore.items.length} 条记录。「合并全部」会合并收藏、笔记、星标、时效和进度。「恢复并替换」会替换${isLocal?"本机":"云端所有设备的"}现有数据，替换前会下载当前备份。</p></div><div class="dialogfoot">${btn('restore','恢复并替换','','soft')}${btn('merge','仅合并新收藏','','soft')}${btn('migrate','合并全部','','primary')}</div>`);return
 }
 let raw=batch.flatMap(f=>InboxIO.parse(f.text,f.name))
 if(!raw.length){toast('没有识别到收藏，请检查文件或粘贴正文');return}
 let map=new Map(state.items.map(r=>[InboxIO.key(r),r])),incoming=new Map()
 for(let row of raw){let key=InboxIO.key(row);if(!key)continue;let r=incoming.get(key);if(!r||(!r.body&&row.body))incoming.set(key,row)}
 for(let [k,row] of incoming){
  let old=map.get(k)
  if(old&&(old.deleted||old.body||(!row.body&&(old.summary||!row.summary))))continue
  let rec=normalize(old?{...row,title:old.title||row.title,author:old.author||row.author,tags:old.tags,summary:old.summary||row.summary,category:getGroup(old)==='其他'?'':getGroup(old)}:row,old)
  if(old?.kind==='作者简介'&&old.summary)Object.assign(rec,{kind:old.kind,summary:old.summary,points:old.points,shortTitle:old.shortTitle})
  staged.push({rec,existing:!!old,ok:true})
 }
 let dup=raw.length-staged.length
 show('核对收藏',`<div class="dialogbody"><p class="explain">新增 ${staged.filter(x=>!x.existing).length} 条，补充 ${staged.filter(x=>x.existing).length} 条，跳过重复 ${dup} 条。</p>
 ${staged.length?`<div class="selection">${btn('choose','全选','','textbtn','data-pick="all"')}${btn('choose','仅 AI 相关','','textbtn','data-pick="ai"')}${btn('choose','清空选择','','textbtn','data-pick="none"')}</div>`:'已有的收藏不会重复添加。'}
 <div class="review">${staged.map(({rec:r,existing},i)=>`<label><input type="checkbox" checked data-preview="${i}">${logo(r.source)}<span><b>${esc(label(r))}</b><small>${esc(getGroup(r))} · ${existing?'补充资料':r.summary?'有摘要':'待补充正文'}</small></span></label>`).join('')}</div></div>
 <div class="dialogfoot">${btn('backadd','上一步','','soft')}${btn('confirm','确认导入 '+staged.length+' 条','','primary',staged.length?'':'disabled')}</div>`)
}
function selection(){
 const count=staged.filter(r=>r.ok).length,b=$('[data-do="confirm"]')
 b.disabled=!count;b.textContent='确认导入 '+count+' 条'
}
function confirmImport(){
 let rows=staged.filter(r=>r.ok)
 for(let {rec,existing} of rows)if(existing)Object.assign(one(rec.id),rec);else state.items.push(rec)
 close();date=today();delete state.editions[date];slideId='';updated();const added=rows.some(({rec})=>available().some(g=>g.extraIDs.includes(rec.id)))
 navigate(added?'guide':'all');if(added){bookFilter='新增摘编';render()}
 const hidden=rows.filter(x=>!visible(x.rec)).length
 toast('已整理 '+rows.length+' 条收藏，其中 '+rows.filter(x=>x.rec.summary).length+' 条有摘要'+(hidden?'，按时效隐藏 '+hidden+' 条':''));staged=[]
}
function backupLoad(merge,migrate=false){
 const current=structuredClone(state)
 let rows=merge?state.items.slice():[],keys=new Set(rows.map(r=>InboxIO.key(r)))
 for(let r of restore.items){
  const x=normalize({...r,category:r.group||r.topic}, {},true),k=InboxIO.key(x)
  if(!k||keys.has(k)||merge&&x.deleted)continue
  const seed=SEED.rows.find(item=>x.url?item.url===x.url:item.id===r.id)
  if(seed&&!rows.some(v=>v.id===seed.id)){
   x.id=seed.id
   if(isLocal&&seed.guideId)x.guideId=seed.guideId
   if(migrate&&Object.keys(seed).every(f=>JSON.stringify(r[f])===JSON.stringify(seed[f]))){
    // Do not reclassify or trim any untouched seed material when replaying an older backup.
    const exact=structuredClone(seed)
    for(const k of ['starred','read','deleted','note','visibility'])if(x[k])exact[k]=x[k]
    if(x.body)Object.assign(exact,x)
    rows.push(exact);keys.add(k);continue
   }
  }
  rows.push(x);keys.add(k)
 }
 if(!merge){if(!migrate)backup();state.history={};state.editions={};state.book=cleanBook(restore.book);let p=restore.preferences||defaultPrefs;state.preferences={name:str(p.name).slice(0,15),interests:Array.isArray(p.interests)?p.interests.filter(t=>categories.includes(t)):groups.slice(),limit:[3,5,8,10].includes(p.limit)?p.limit:5,layout:p.layout==='grid'?'grid':'list'}}
 if(!merge)state.preferences.aging=restore.preferences?.aging==='label'?'label':'auto'
 state.items=rows
 if(migrate){
  // Only supplied rows participate. Omitted records aren't deletions during migration.
  const imported=state
  const baseline=emptyState()
  const importedIds=new Set(rows.map(r=>r.id))
  baseline.items=baseline.items.filter(r=>importedIds.has(r.id))
  for(const r of imported.items){
   const original=originals.get(r.id)
   if(!original)continue
   for(const k of ['note','starred','read','deleted','body','duration','shortTitle','folder','approx','points','kind']){
    if(!(k in original)&&(!r[k]||Array.isArray(r[k])&&!r[k].length||k==='kind'&&!r.summary))delete r[k]
   }
   if(original.savedAt&&Date.parse(original.savedAt)===Date.parse(r.savedAt))r.savedAt=original.savedAt
   // Preserve untouched seed fields and their wire representation on migration.
   for(const key of Object.keys(original))if(r[key]===undefined)r[key]=original[key]
  }
  state=mergeCaptionDesk(baseline,imported,current)
 }
 restore=null;close();updated();navigate('all');toast('已导入备份')
}
function options(){
 active=null
 show('工作台设置',`<form id="preferences"><div class="dialogbody fields">
 <label class="field">称呼<input name="name" value="${esc(prefs().name)}" maxlength="15" placeholder="可以留空"></label>
 <label class="field">每天最多精选<select name="limit">${[3,5,8,10].map(v=>opt(v,v+' 条',prefs().limit)).join('')}</select></label>
 <div class="field">优先关注<div class="opts">${categories.map(g=>`<label><input type="checkbox" name="interest" value="${g}" ${prefs().interests.includes(g)?'checked':''}><span>${g}</span></label>`).join('')}</div></div>
 <small>按本地日期精选创作方法，优先关注主题、新增摘编、常用和未读方法，尽量避开前两天的推荐。未打开工作台的往期会按当前条件回算。</small>
 <label class="field">时效筛选${timingMode()}</label>
 <small>仅加标签时，可能过时的内容仍在收藏列表。已隐藏与待核实的收藏均不进入简报。可在「时效管理」中调整单条收藏。</small>
 <div class="sync-info">${isLocal?`<b>本机体验空间</b><span id="syncInfo">${esc(lastFailure||statusText)}</span><small>当前浏览器单独保存示例、收藏和笔记。登录后会进入独立的私人云空间，本机数据不会自动上传。</small><div class="actions">${btn('login','登录云空间','CloudCheck','textbtn')}${btn('address','复制网址','Copy','textbtn')}</div>`:`<b>个人云空间</b><span id="syncInfo">${esc(lastFailure||statusText)}</span>
 <small>在 Mac、Windows 和手机上使用同一个网址，用仅授权给 shizhi-data 的令牌登录。收藏、笔记、阅读进度和偏好会自动同步。离线改动暂存在此设备。内容修改会在私有仓库中保留版本记录。</small>
 <div class="actions">${btn('sync','立即同步','RefreshCcw','textbtn')}${btn('address','复制网址','Copy','textbtn')}<button type="button" data-do="logout" class="textbtn">退出登录</button></div>`}</div>
 <div class="smallrow">${btn('backup','导出备份','FileJson','soft')}${btn('add','迁移旧版备份','Upload','soft')}${btn('trash','回收站 · '+state.items.filter(r=>r.deleted).length,'Trash2','soft')}</div>
 </div><div class="dialogfoot">${btn('close','取消','','soft')}<button class="primary" type="submit">保存设置</button></div></form>`)
}
function trash(){
 let rs=state.items.filter(r=>r.deleted)
 show('回收站',`<div class="dialogbody"><small>仅影响当前工作台的列表，原平台不受影响。</small>${rs.length?rs.map(r=>`<div class="deleted"><span>${esc(label(r))}</span>${btn('recover','恢复','Undo2','soft',keyId(r.id))}</div>`).join(''):'<p>回收站为空。</p>'}</div>`)
}
function more(id){
 const r=one(id)
 show('收藏操作',`<div class="dialogbody more">${timeActions(r)}${btn('read',r.read?'标为未读':'标为已读','CircleCheck','',keyId(id))}${btn('edit','编辑或补充正文','Pencil','',keyId(id))}${r.url?btn('copy','复制原文链接','Copy','',keyId(id)):''}${btn('remove','移到回收站','Trash2','',keyId(id))}</div>`,'compact')
}
function download(name,content,mime='text/markdown'){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:mime+';charset=utf-8'}))
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)
}
function backup(){download('拾知-备份-'+today()+'.json',JSON.stringify({format:'shizhi-1',items:state.items,preferences:prefs(),book:state.book},null,2),'application/json')}
const md=t=>String(t||'').replace(/[\\`*_\[\]<>#|]/g,'\\$&').replace(/\n+/g,' ')
function exportList(){
 if(view==='plans')return exportProjects()
 if(view==='topics'&&!query)return exportPaths()
 if(view==='classroom')return saveBook(bookResults(),'动态课堂')
 if(bookMode())return saveBook(bookResults(),view==='today'&&!query?'每日简报 · '+dateCN(date):'创作手册',view==='guide'&&!query&&bookFilter==='全部'&&!bookGroup?SEED.areas:[])
 const rs=view==='topics'&&!query?activeRows():libraryRows(),title='收藏索引',d=today()
 if(view==='star'&&!query&&!rs.length)return saveBook(available().filter(g=>g.starred),'常用方法')
 if(!rs.length){toast('没有可以导出的内容');return}
 let text='# 拾知 · '+title+'　'+dateCN(d)+'\n\n'+rs.length+' 条收藏。视频摘要根据可用字幕或作者简介整理，自动字幕可能有识别误差。\n\n'
 text+=rs.map((r,i)=>'## '+(i+1)+'. '+md(label(r))+'\n\n'+[sourceNames[r.source],md(r.author),getGroup(r),dateSaved(r),statusOf(r).label].filter(Boolean).join(' · ')+'\n\n'+md(r.summary||'待补充正文')+'\n\n'+(r.points?.length?(r.kind==='作者简介'?'试做建议':'要点')+'\n\n'+r.points.map(p=>'- '+md(p)).join('\n')+'\n\n':'')+(r.note?'笔记　'+md(r.note)+'\n\n':'')+(r.url?'[查看原文](<'+r.url+'>)\n\n':'')).join('')
 download('拾知-'+title+'-'+d+'.md',text)
}
function exportPaths(){saveBook(available(),'AI 创作手册',SEED.areas)}
let lastPaste=''
document.addEventListener('click',async e=>{
 let el=e.target.closest('[data-do]')
 if(!el)return
 let {do:act,id,key}=el.dataset
 switch(act){
 case 'autoSetup':close();navigate('collector');break
 case 'autoFilter':autoSource=key;nShown=36;render();break
 case 'captionRetry':retryCaptions();break
 case 'autoPref':changeAuto(key);break
 case 'autoRefresh':{
   const sent=Date.now();wakeAuto()
   setTimeout(()=>{if(view==='collector')toast(autoPing>=sent?'扩展已连接':'未检测到扩展。安装后请刷新此页。')},950);break
 }
 case 'autoRetry':sendAuto('retry');wakeAuto();toast('已请求重试');break
 case 'close':close();break
 case 'applyStep':openAssistant(id,false,Number(key));break
 case 'assistant':openAssistant(id);break
 case 'agentStage':visitAgentStep(Number(key));break
 case 'switchPicks':switchPicks();break
 case 'refineIdea':{
  const target=$('#revision')
  if(target.value.length+key.length+1<=target.maxLength&&!target.value.includes(key))target.value+=(target.value?'。':'')+key
  target.focus();break
 }
 case 'idea':anchor=null;$('#brief').value=key;prepareBrief();break
 case 'quick':runBrief();break
 case 'modelSettings':{
  if(draft){present($('#cloudbox'));break}
  if($('#early').childElementCount){dismissAuth();$('#early').replaceChildren();el.setAttribute('aria-expanded','false');break}
  el.setAttribute('aria-expanded','true')
  $('#early').innerHTML=authBanner();providerUI();break
 }
 case 'addMaterial':addMaterial(Number(key));break
 case 'exchange':await acceptCode();break
 case 'forgetRouter':router.disconnect();connectBox('已断开。可在 OpenRouter 的 Keys 页面撤销授权。');statusLine('');break
 case 'reconnect':dismissAuth();connectBox();break
 case 'discardReview':visitAgentStep(draft?.old?2:0);break
 case 'revise':prepareBrief(true);break
 case 'inference':await runInference();break
 case 'abortModel':stopThinking();setWorking(false);statusLine('已停止等待。已发送的请求可能继续执行并计费。');break
 case 'copyPlan':await copyPlan();break
 case 'savePlan':savePlan();break
 case 'saveTop':case 'storePlan':storePlan();break
 case 'resumePlan':resumePlan(id);break
 case 'newPlan':planDirty=false;lastPlan=null;briefText='';savedPlanId='';openAssistant();break
 case 'planBack':openAssistant('',true);break
 case 'play':playLesson(id);break
 case 'slide':slideId=id;render();break
 case 'topic':{
  const left=$('.topicstrip').scrollLeft;homeTopic=key;render();$('.topicstrip').scrollLeft=left;break
 }
 case 'allGuides':navigate('guide');break
 case 'menu':updateTray(innerWidth<900?!document.body.classList.contains('menu-open'):document.body.classList.contains('collapsed'));break
 case 'planFilter':planFilter=key;nShown=36;render();break
 case 'resetPlans':navigate('plans');break
 case 'finder':openFinder(query);break
 case 'tryIdea':cycleIdea();break
 case 'continueLesson':{
  const point=playPoint()
  if(point)playLesson(point.guide.id,point.at)
  break
 }
 case 'nav':if(groups.includes(key)&&el.closest('aside')){navigate('guide');bookGroup=key;render()}else navigate(key);break
 case 'tag':if(view==='aging')view='all';query=key;folder='';category='';filter='全部';render();window.scrollTo(0,0);break
 case 'begin':case 'lesson':readLesson(id);break
 case 'guideSearch':navigate('guide',query);break
 case 'rawSearch':navigate('all',query);break
 case 'bookFilter':bookFilter=key;render();break
 case 'bookGroup':bookGroup=key;render();break
 case 'bookReset':navigate('guide');break
 case 'pin':case 'learn':case 'shelve':changeGuide(id,act,el);break
 case 'prompt':case 'copyLesson':await copyGuide(id,act,el);break
 case 'starExport':saveBook(available().filter(g=>g.starred),'常用方法');break
 case 'guideExport':saveBook([guideById(id)],guideById(id).title);break
 case 'prev':case 'next':case 'now':slideId='';date=act==='now'?today():shift(date,act==='prev'?-1:1);render();break
 case 'list':case 'grid':prefs().layout=act;persist();render();break
 case 'filter':filter=key;nShown=36;render();break
 case 'restoreStart':{
  $('#start-brief').value=rememberedStart
  syncStart(rememberedStart);rememberedStart='';markInspiration()
  $('#start-brief').focus();break
 }
 case 'moreRows':nShown+=36;render();break
 case 'open':if(el.dataset.path)seq=[];detail(id);break
 case 'more':more(id);break
 case 'seeHidden':manageHidden();break
 case 'timefilter':ageTab=key;nShown=36;render();break
 case 'timeitem':showTiming(one(id));break
 case 'visibility':setVisibility(id,el.dataset.choice);break
 case 'read':if(!active)close();changeItem(id,'read');break
 case 'star':changeItem(id,'starred');break
 case 'copy':try{await navigator.clipboard.writeText(one(id).url);close();toast('原文链接已复制')}catch{show('复制链接','<div class="dialogbody"><input readonly id="copy" value="'+esc(one(id).url)+'"></div>');$('#copy').select()}break
 case 'remove':case 'recover':one(id).deleted=act==='remove';close();updated();if(act==='recover')trash();else toast('已移到回收站，可从设置恢复');break
 case 'trash':trash();break
 case 'prefs':options();break
 case 'export':exportList();break
 case 'backup':backup();break
 case 'address':try{await navigator.clipboard.writeText(deskUrl);toast('网址已复制')}catch{toast(deskUrl)}break
 case 'edit':edit(id||'');break
 case 'add':add();break
 case 'preview':lastPaste=$('#paste').value;preview([{text:lastPaste,name:''}]);break
 case 'backadd':add(lastPaste);break
 case 'choose':$$('[data-preview]').forEach((b,i)=>{b.checked=staged[i].ok=el.dataset.pick==='all'||el.dataset.pick==='ai'&&staged[i].rec.ai});selection();break
 case 'confirm':confirmImport();break
 case 'restore':case 'merge':case 'migrate':backupLoad(act==='merge',act==='migrate');break
 case 'logout':if(dirty){await syncNow();if(dirty){toast('改动还未上传，请先同步或导出备份。');break}}await logout();break
 case 'login':await logout();break
 case 'sync':if(statusText==='重新登录'){await logout()}else syncNow(true);break
 }
})
document.addEventListener('input',e=>{
 let el=e.target
 if(el.id==='brief'||el.id==='revision'){
  if(draft)clearReview()
  if(el.id==='brief')$('.agentsteps [data-key="1"]').disabled=!el.value.trim()
  return
 }
 if(el.id==='q'){
  if(!query&&el.value)returnScroll=scrollY
  query=el.value;render()
  window.scrollTo(0,query?0:returnScroll)
 }
 if(el.id==='guide-note'){const g=guideById(el.dataset.id);if(g)g.note=memo(g.id).note=el.value;persist();return}
 if(el.id==='note'&&active){one(active).note=el.value;persist()}
})
document.addEventListener('change',e=>{
 let el=e.target
 if(el.id==='folder'){folder=el.value;nShown=36;render()}
 if(el.id==='category'){category=el.value;nShown=36;render()}
 if(el.id==='sort'){sort=el.value;render()}
 if(el.name==='aging'&&el.closest('.rules')){
  prefs().aging=el.value;ageTab=el.value==='label'?'check':'hidden';nShown=36;updated()
  toast(el.value==='label'?'已改为仅加标签，手动隐藏仍然生效':'已恢复自动隐藏')
 }
 if(el.id==='planOrder'){planOrder=el.value;render()}
 if(el.id==='date'&&el.value&&el.value<=today()){slideId='';date=el.value;render()}
 if(el.id==='upload'&&el.files.length)files(el.files)
 if(el.hasAttribute('data-preview')){staged[Number(el.dataset.preview)].ok=el.checked;selection()}
})
modal.addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.id==='plan-form')return prepareBrief()
 if(e.target.id==='editor')return saveForm(e.target)
 const fd=new FormData(e.target)
 state.preferences={...prefs(),aging:fd.get('aging'),name:fd.get('name').trim(),interests:fd.getAll('interest'),limit:Number(fd.get('limit'))}
 close();date=today();delete state.editions[date];slideId='';updated();toast('已更新简报偏好')
})
modal.addEventListener('close',()=>{
 // A close event can arrive after the next dialog has already opened.
 if(modal.open)return
 clearReview();stopPlayer();active=null;returnPlan=false
 if(modal.classList.contains('finder'))modal.replaceChildren()
 render()
})
modal.addEventListener('click',e=>{if(e.target===modal){let b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!modal.open){
  if(document.body.classList.contains('menu-open')){updateTray(false);return}
  if(query){e.preventDefault();query='';render();window.scrollTo(0,returnScroll)}
 }
 if(ready&&!modal.open&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(document.body.classList.contains('menu-open'))updateTray(false);openFinder(query)}
})
document.addEventListener('paste',e=>{
 if(!ready||modal.open||e.target.matches('textarea,input,[contenteditable]'))return
 let t=e.clipboardData.getData('text/plain')
 if(t){e.preventDefault();lastPaste=t;add(t);if(/^\s*\[\s*\{/.test(t))preview([{text:t,name:''}])}
})
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()})
document.addEventListener('drop',e=>{if(ready&&e.dataTransfer.files.length){e.preventDefault();if(!modal.open||$('#upload'))files(e.dataTransfer.files)}})
function dayChange(){if(!ready)return;let now=today();if(now!==lastToday&&!modal.open){if(date===lastToday)date=now;lastToday=now;render()}}
window.addEventListener('focus',dayChange);setInterval(dayChange,30000)
start()
})()

}
