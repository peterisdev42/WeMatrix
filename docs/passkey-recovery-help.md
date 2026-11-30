# Passkey 恢复密钥备份（Help 源稿）

这是可选功能。你可以始终自行保管 Matrix 恢复密钥。WeMatrix 使用恢复专用 Passkey 的 PRF 在设备端加密恢复密钥，Homeserver 仅保存加密副本及必要参数。登录方式不影响该功能，登录 Passkey 与恢复 Passkey 独立。使用 Passkey 备份不能保证所有历史消息都有 Matrix Key Backup。

## 选择绑定域名

默认使用当前 Web 客户端的完整域名。如果已登录的 Matrix Server Name 对应域名允许 ROR，且浏览器发现授权，则可选择自己的 Homeserver 域名；这不改变密文存储位置。选择 Homeserver 可降低对客户端域名的依赖。跨客户端仍需兼容的格式、稳定事件类型、原凭证、PRF 支持和域名授权。父域覆盖更多子域，信任范围也更大。

## 为自己的服务器配置 ROR

例如 MXID 为 @alice:example.org、当前网页为 https://wematrix.org，想把 RP ID 设为 example.org。由域名管理员在 https://example.org/.well-known/webauthn 通过 HTTPS 提供：

```json
{"origins":["https://wematrix.org"]}
```

响应 Content-Type: application/json。为让网页自动发现，可添加 Access-Control-Allow-Origin: https://wematrix.org（或仅针对这份公开静态文件设置 *），并允许该 GET。CORS 不是浏览器 WebAuthn 内部 ROR 校验的要求。只有确实信任的网页 origin 才能列入授权；不要添加不受信任的站点。若 RP ID 是其他子域，授权文件须位于该子域。无需修改 Synapse、MAS、Pocket ID，也无需独立恢复服务器。

参考 [WebAuthn Level 3](https://www.w3.org/TR/webauthn-3/#sctn-related-origins)。实际浏览器及密码管理器必须支持 ROR 和 PRF。无法自动发现时默认继续使用客户端域名；已有凭证不能靠改 RP ID 或自动回退恢复。

## 迁移、删除及备用

更改绑定域名需验证旧恢复凭证或标准恢复密钥，并创建新的 Passkey。新凭证验证、写入及确认后才能解除原绑定，也可选择保留。旧凭证不会自动从密码管理器删除；已复制的历史密文无法撤销。若丢失 Passkey 或平台不支持 PRF，可用自己保存的标准恢复密钥。建议独立保存标准恢复密钥。停用此功能不会删除 Matrix 标准 Key Backup。

本文件是未来 Help 页面发布的源稿；本次未实现 UI 或发布站点。
