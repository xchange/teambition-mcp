# Teambition MCP · DSH 插件

把 Teambition 的业务 MCP 服务接入 DeepSeek Harness（DSH）。安装并连接账号后，AI 助手可以在授权范围内使用 Teambition 提供的项目和任务工具。可用操作取决于服务端实际提供的工具以及当前账号权限。

这是一个 **Host-only 本地 bundle**。它复用 DSH 自带的 MCP 管理器、MCP 客户端和插件页账户界面，不自行实现 OAuth，也不在代码或配置中保存客户端密钥、访问令牌或 `UserToken`。

## 连接账号

1. 在 DSH 的 **Plugins（插件）** 页点击 **Add plugin（添加插件）**。在 **包名或地址** 输入框中填入本目录的绝对路径，点击 **安装**；完成后如出现 **立即启用**，点击它，或者在插件列表中启用 **Teambition MCP**。
2. 打开 **Teambition MCP** 的卡片或详情，在 **Teambition 账户** 区点击 **连接 Teambition**。如果浏览器没有自动打开，点击账户区的 **打开授权页面**。
3. 在 Teambition 页面登录并核对授权范围，确认后返回 DSH。账户区会自动刷新为已连接。
4. 回到对话，直接说明需求，例如「请查询我参与的 Teambition 项目，列出项目名称和链接」或「查询我负责且尚未完成的任务，按项目整理」。连接成功后的账户区也会提示下一步。

> [!IMPORTANT]
> 浏览器中的授权必须回调到**运行 DSH 的这台电脑**上的回环地址。DSH 或浏览器经远程机器、容器端口转发、反向代理或 `publicUrl` 访问时，回调可能失败。请在这台电脑的浏览器中授权，并保持 DSH 的监听地址与端口不变。

### 工具如何出现

插件使用 `toolLoading: 'on-demand'`。模型默认只会看到加载入口 `mcp__teambition__load_tools` 和工具目录；需要 Teambition 工具时，模型先加载所需工具再调用。这样不必把全部远程工具定义都放进每次请求。工具名称、参数和权限由 Teambition 服务端及当前授权决定，插件不硬编码任何业务工具。

### 重新授权、退出与停用

- **授权续期与重新连接**：DSH 会使用刷新令牌自动续期；需要重新连接时，按账户区的提示操作。**重新授权**在成功前保留旧授权；**取消**重新授权不会断开已有连接，也不会自动关闭已打开的 Teambition 授权页，可手动关闭它。
- **退出登录**：账户区的 **退出登录** 只删除本机保存的 Teambition 授权，不调用服务端撤销端点，也不会在 Teambition 侧移除授权。之后需要重新连接。
- **停用插件**：停用或卸载此 bundle 会注销 `teambition` 服务、撤回其工具并移除账户区。DSH 凭证库中可能保留既有授权记录；需要时先在账户区退出登录。

## 更多资料

- [授权与 DCR 流程](docs/authorization.md)：端点发现、动态客户端注册、令牌管理及 DSH 的限制。
- [开发与验证](docs/development.md)：测试、文件说明、验证范围与维护注意事项。
- 官方文档：[Teambition MCP](https://open.teambition.com/docs/documents/68ad4901f7d70fb6fb33f159)、[AI 集成概述](https://open.teambition.com/docs/documents/6aa77393f6a464378fce9b99)、[Teambition Skill 使用指南](https://open.teambition.com/docs/documents/6a561ee8662d4dfb252d0bb8)、[开放平台文档检索 MCP](https://open.teambition.com/docs/documents/695b28bcfca732ddb816bd7e)。

> [!NOTE]
> 业务查询和任务操作使用本插件接入的 `/api/mcp/v2`；官方文档中的 `/docs/mcp` 是另一个只检索开发文档的 MCP，不能查询个人项目或任务。
