## 项目简介

这是一个基于微信小程序和腾讯云开发构建的俱乐部活动管理系统，适用于会员型社群、校友组织、学习社群和活动运营团队。项目围绕“会员注册 - 活动发布 - 报名审核 - 签到核销 - 积分沉淀 - 后台运营”这条主链路实现，已经具备完整的前后端业务闭环。

当前仓库不是通用空模板，而是已经结合实际业务做过定制的版本。系统中已经落地的能力包括会员资料收集、会员群与活动群访问控制、活动报名表单、自助扫码签到、积分记录与排行榜、内容页管理，以及后台活动和用户管理等。

## 适用场景

- 俱乐部、社团、校友会、行业社群的活动运营
- 需要报名审核、签到核销和会员沉淀的小程序项目
- 希望使用微信云开发快速上线、不单独维护服务器的活动管理系统

## 核心功能

### 1. 会员体系

- 支持微信登录、会员注册、个人资料完善和资料编辑
- 支持自定义会员字段采集，例如公司、职位、投资经验、是否校友、年级、意向部门等
- 支持未注册用户访问限制，例如“会员群”页面仅注册用户可进入，未注册用户自动跳转注册页
- 支持“会员群”“活动群”“关于我们”“用户协议”等内容页入口管理

### 2. 活动管理

- 支持后台创建和编辑活动
- 支持配置活动海报、轮播图、活动介绍、报名人数限制、审核规则、取消规则等
- 支持活动详情页展示海报、活动时间、地点、报名状态和报名人数
- 活动详情内容支持按 Markdown 方式渲染，优先读取 `ACTIVITY_FORMS` 中标题为“活动介绍”的内容

### 3. 报名与审核

- 支持用户报名活动
- 支持活动报名字段自定义，例如姓名、手机、公司、职位、渠道、学历等
- 支持后台查看报名名单、审核报名、导出报名信息
- 支持用户取消报名，并同步处理状态和后续积分逻辑

### 4. 签到与核销

- 支持管理员在后台为活动生成自助签到二维码
- 支持用户在“我的”页面扫码签到
- 支持管理员手动核销签到和取消签到
- 当前签到码已支持长期有效，便于测试和线下场景使用

### 5. 积分系统

- 支持签到成功后自动增加积分
- 支持取消签到时扣除对应积分
- 支持积分变动记录
- 支持积分排行榜和个人积分页展示
- 当前默认签到一次增加 `10` 积分

### 6. 内容与后台运营

- 支持公告通知管理
- 支持关于页、协议页、会员群和活动群内容维护
- 支持后台活动管理、报名管理、用户管理和内容管理
- 支持管理员后台登录

## 技术架构

### 前端

- 微信小程序原生开发
- 页面目录位于 `miniprogram/projects/club`
- 通用组件、通用行为、工具类和样式抽离在 `miniprogram/cmpts`、`miniprogram/comm`、`miniprogram/helper`、`miniprogram/style`

### 后端

- 基于腾讯云开发
- 云函数主入口为 `cloudfunctions/mcloud`
- 业务代码位于 `cloudfunctions/mcloud/project/club`
- 采用控制器 `controller` + 服务层 `service` + 数据模型 `model` 的组织方式

### 数据与资源

- 云数据库用于存储用户、活动、报名、积分记录、内容页等业务数据
- 云存储用于活动图片、二维码和上传文件
- 云函数负责登录、活动管理、报名、签到、积分等逻辑

## 项目结构

```text
.
├── miniprogram/                         小程序前端
│   ├── projects/club/                   项目主业务代码
│   │   ├── pages/                       页面
│   │   ├── cmpts/                       项目级组件
│   │   ├── public/                      项目业务配置
│   │   └── style/                       项目样式
│   ├── helper/                          通用工具
│   ├── comm/                            通用业务逻辑
│   ├── cmpts/                           通用组件
│   └── setting/                         小程序环境配置
├── cloudfunctions/
│   └── mcloud/                          云函数主工程
│       ├── config/                      云函数环境配置
│       ├── framework/                   框架层
│       └── project/club/                俱乐部业务代码
├── docs/                                项目文档
└── 俱乐部活动小程序安装使用手册.docx     安装与使用手册
```

## 关键配置文件

### 小程序端配置

- [miniprogram/setting/setting.js](/Users/wenhaoouyang/WeChatProjects/俱乐部/miniprogram/setting/setting.js)
  - `CLOUD_ID`：小程序端使用的云环境 ID
  - `MOBILE_CHECK`：是否启用手机号真实性校验
  - `CACHE_LIST_TIME`：前端列表缓存时间

### 项目业务配置

- [miniprogram/projects/club/public/project_setting.js](/Users/wenhaoouyang/WeChatProjects/俱乐部/miniprogram/projects/club/public/project_setting.js)
  - 会员信息字段
  - 活动信息字段
  - 活动报名字段
  - 内容页入口配置
  - 会员群 / 活动群页面 key 配置

### 云函数端配置

- [cloudfunctions/mcloud/config/config.js](/Users/wenhaoouyang/WeChatProjects/俱乐部/cloudfunctions/mcloud/config/config.js)
  - `CLOUD_ID`：云函数环境 ID
  - `COLLECTION_PRFIX`：数据库集合前缀
  - `TEST_MODE`：测试模式开关

### 积分配置

- [cloudfunctions/mcloud/project/club/public/project_config.js](/Users/wenhaoouyang/WeChatProjects/俱乐部/cloudfunctions/mcloud/project/club/public/project_config.js)
  - `POINTS_CONFIG.CHECKIN_POINTS`：签到积分
  - `POINTS_CONFIG.ENABLED`：积分系统是否启用

## 本地开发与运行

### 开发准备

1. 安装微信开发者工具
2. 导入项目根目录 `/Users/wenhaoouyang/WeChatProjects/俱乐部`
3. 准备一个可用的腾讯云开发环境
4. 将前后端配置中的 `CLOUD_ID` 改成你的云环境 ID

### 需要重点检查的配置

1. [miniprogram/setting/setting.js](/Users/wenhaoouyang/WeChatProjects/俱乐部/miniprogram/setting/setting.js)
2. [cloudfunctions/mcloud/config/config.js](/Users/wenhaoouyang/WeChatProjects/俱乐部/cloudfunctions/mcloud/config/config.js)
3. [project.config.json](/Users/wenhaoouyang/WeChatProjects/俱乐部/project.config.json)

### 启动步骤

1. 在微信开发者工具中打开小程序工程
2. 安装或更新云函数依赖
3. 上传并部署 `cloudfunctions/mcloud`
4. 编译小程序并进入页面调试

## 部署说明

### 小程序端

- 确认 `app.json`、页面配置和 tabBar 配置正确
- 确认项目图片、样式和页面路由完整
- 编译通过后上传代码并提交微信审核

### 云函数端

- 部署 `mcloud` 云函数
- 确认数据库集合已初始化
- 确认云存储权限、二维码生成和文件上传逻辑正常

### 数据初始化

项目运行前，至少需要保证以下业务能力可用：

- 用户集合
- 活动集合
- 报名集合
- 积分记录集合
- 内容页配置集合

如果是首次部署，建议结合仓库中的文档和 Word 安装手册一起初始化。

## 默认后台信息

- 后台超级管理员默认账号：`admin`
- 默认密码：`123456`

首次登录后台后应立即修改默认密码，并创建新的管理员账号，避免继续使用默认凭据。

## 业务说明

### 会员群页面访问逻辑

- 已注册用户可正常进入“会员群”页面
- 未注册用户进入后会跳转到会员注册页

### 活动详情 Markdown 渲染逻辑

- 活动详情页优先读取 `ACTIVITY_FORMS` 中标题为“活动介绍”的内容
- 该内容会按 Markdown 格式解析并展示
- 若未配置该字段，则回退到原始活动详情内容

### 签到积分逻辑

- 用户扫码签到后自动增加积分
- 不允许重复签到
- 取消签到后自动扣除对应积分
- 积分记录会写入积分历史中，用于“我的积分”和排行榜展示

## 当前项目特点

相对基础活动模板，这个仓库已经包含以下偏业务化的改造：

- 首页和活动详情页已做品牌化 UI 调整
- 会员群、活动群、内容页访问流程已打通
- 自助签到码生成与扫码签到能力已启用
- 积分系统、积分记录和积分排行榜已接入
- 活动详情已支持更适合运营编辑的 Markdown 展示方式

## 文档说明

- 根目录包含多个实现记录、修复总结和部署说明文档
- `docs/` 目录下保存了补充文档
- 根目录 `俱乐部活动小程序安装使用手册.docx` 可作为部署和交接参考

## 演示与截图

- 当前 `README` 已移除原有截图
- 如需查看界面效果，建议直接在微信开发者工具中运行本项目

## 作者

- 如有疑问，可用于开发交流、功能定制、部署协助和问题排查
- 联系方式可按你自己的实际信息补充在此处
