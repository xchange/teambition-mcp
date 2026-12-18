# 开发与验证

这是一个纯 JavaScript 的 DSH Host-only bundle，不需要构建步骤，也没有运行时 npm 依赖。插件只通过 DSH 注入的服务对象工作：`index.js` 没有导入 DSH 内部模块，因此不需要为这些内部模块声明打包依赖。

## 运行测试

```sh
npm test
```

测试使用 Node.js 内置测试运行器，不访问 Teambition，不需要账号、令牌或浏览器。会验证：

- 注册载荷只包含公有云 Streamable HTTP 端点、`toolLoading: 'on-demand'` 和 `oauth.credentialKey`；`oauth` 中没有 `clientId`，也没有静态请求头；
- 账户区绑定 `mcp:teambition` 与 `@local/teambition-mcp`，英中文案的所有必需字段非空，退出文案明确只删除本地授权；
- 没有可选账户服务的组合仍可注册 MCP 服务，不抛错；
- bundle 清单、版本范围、补丁、双语元数据与自包含图标的基本约束。

也可以单独检查语法与打包文件：

```sh
node --check index.js
npm pack --dry-run
```

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `index.js` | 注册 MCP 服务与账户区；提供中英文账户文案 |
| `cordis.patch.yml` | 将一个 Host 插件行插入 bundle |
| `package.json` | 包清单、DSH bundle 与资源导出、版本范围 |
| `locale/en.json`、`locale/zh.json` | 插件页标题和描述 |
| `icon.svg` | 原创自包含图标：项目清单与勾选徽记，无文字、脚本或远程资源 |
| `README.md` | 最主要的安装、连接和使用指引 |
| `docs/authorization.md` | OAuth、DCR 与 DSH 行为说明 |
| `docs/development.md` | 本文件 |
| `test/plugin.test.js`、`test/manifest.test.js` | 无外部依赖的 Node.js 测试 |

## 安装位置与更新

在 DSH `0.3.0-rc.3` 中，通过插件页的 **Add plugin** 添加本目录；添加对话框接收本地目录路径，不是目录选择器。项目以 `link:` 依赖链接到 DSH 的 Desktop profile，因此修改本目录后无需重新拷贝文件。

安装成功时插件管理器应返回 `application: "applied"`、无 warnings，插件列表中的 `@local/teambition-mcp` 应启用并显示自己的图标与双语元数据。bundle 插入的 Host 行名称为 `teambition-mcp`，在 Plugins 页中表现为一个插件。该行有意不导出 `Config`：当前版本没有用户可调的配置，所有端点与凭证记录键都在 `index.js` 顶部集中定义。

## 兼容性与文案

- `engines.dsh` 为 `^0.3.0-rc.3`，依赖 `mcpManager.register`、`mcpAccounts.register` 及 OAuth 的 `{ credentialKey }` 配置；升级 DSH 后应先查看这些包的 README 并用新版本重新运行本目录测试与真实授权流程。
- 插件自带的账户文案提供英文与简体中文；其他 DSH 语言回退为英文。插件详情的 README 只有中文，英文元数据说明在 `locale/en.json`。这是有意的当前范围，不是全语言验收。
- 真实 OAuth 登录必须由账号本人在浏览器中完成；测试不会请求或保存您的 Teambition 凭据。请不要把真实 token 写入配置、测试或 issue。
- 发布或安装后如果未看到工具：先确认账户区已连接；再确认当前对话能使用工具调用。按需加载入口为 `mcp__teambition__load_tools`，实际目录在连接成功后由服务端返回。

## 验证边界

- 已核对公开 OAuth 发现文档、MCP 的 `401` 挑战、公开 DCR 端点，并在真实运行中的 DSH 上通过账户注册表启动了授权，确认进入了 Teambition 的授权 URL；详见 `docs/authorization.md`。
- 开发机上未完成 Teambition 登录和授权同意，因此未验证真实令牌交换、令牌刷新、退出登录的远端效果以及项目、任务、评论等业务工具的实际调用。
- 开发环境未取得 DSH 窗口的屏幕录制或 UI 自动化权限，因此没有做渲染后的像素级检查（图标解码、插件详情布局、浅色/深色主题、按钮视觉效果）。已按宿主公开接口和实时账户视图核对结构、文案与状态映射，首次在真实界面使用时仍建议目视确认图标与账户区位置。
