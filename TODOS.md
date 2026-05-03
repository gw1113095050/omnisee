# TODOS

## Phase 2 待完成

### 报告分享
**Priority:** P1
- [ ] 报告页分享按钮需调通（API 鉴权 + 生成分享链接）
- [ ] 海报页面需 puppeteer 截图转 PNG 图片
- [ ] 分享链接支持微信卡片预览（OG meta tags）

### 微信通知
**Priority:** P1
- [ ] 获取公众号 AppSecret（wx1627b197b9a8004c）
- [ ] 配置模板消息 ID
- [ ] `.env.local` 填入 WECHAT_APPSECRET + WECHAT_TEMPLATE_ID
- [ ] 测试分析完成后微信模板消息推送

### 微信支付
**Priority:** P1
- [ ] 获取微信商户号（HSF 类型，支持 H5 支付）
- [ ] 配置 API v3 密钥 + 商户证书
- [ ] `.env.local` 填入 WECHAT_MCH_ID + WECHAT_API_V3_KEY + WECHAT_PRIVATE_KEY_PATH + WECHAT_MCH_SERIAL_NO
- [ ] 微信 H5 环境下测试真实支付

### 微信 OAuth 登录
**Priority:** P2
- [ ] 微信内打开时静默获取 openid
- [ ] 关联 openid 到用户表
- [ ] 后续替代短信验证码登录

## Phase 3 待规划

### 竞品深度扫描（999元）
- [ ] 竞品列表输入
- [ ] AI 抓取公开信息
- [ ] 竞品心智地图生成
- [ ] 格局分析报告

### 管理员后台
- [ ] 线索列表
- [ ] 报告详情查看
- [ ] 人工顾问补充分析

### 运营工具
- [ ] Umami 分析埋点（30分钟工作量）
- [ ] 管理后台数据看板

## Completed
- [x] Next.js 16 项目初始化 + 依赖安装
- [x] 数据库 Schema（5 张表 + GIN 索引）
- [x] 基础设施层（PG pool / Redis / OSS / 限流 / Session）
- [x] AI 解析器（4 道防线）
- [x] 手机号验证码登录（dev 模式）
- [x] 10 题问卷（auto-save localStorage + server）
- [x] AI 分析（DeepSeek API + 异步轮询）
- [x] HTML 报告查看 + 免责声明
- [x] 模拟支付 + 订单管理
- [x] Redis 会话过期（30 分钟 TTL）
- [x] 首页"我的报告"列表
- [x] 分享 API + 海报 HTML 页面
- [x] 浏览器通知（分析完成弹窗）
- [x] 微信支付代码骨架（商户号接入即用）
- [x] 微信模板消息骨架（AppSecret 接入即用）
