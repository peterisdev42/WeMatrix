# WeMatrix

WeMatrix is an open-source, mobile-first Matrix client built as a Progressive Web App, designed to bring a modern, intuitive, and familiar messaging experience to the decentralized Matrix ecosystem.

WeMatrix aims to be a full-featured Matrix PWA client.

## License

WeMatrix follows a dual-licensing model for its project-owned code.

- **Open source** under the [GNU Affero General Public License v3.0 only (AGPL-3.0-only)](LICENSE).
- **Alternative commercial licensing** may be granted through a separate written agreement. See the [Commercial Licensing policy](LICENSE-COMMERCIAL.md).

Commercial use is permitted under the AGPLv3, subject to its terms. Activities permitted under that license need no separate agreement. Third-party components are subject to their [respective licenses](THIRD-PARTY-NOTICES.md).

See [Contributing](CONTRIBUTING.md) for the current external contribution policy and the [deployment guide](docs/legal/DEPLOYMENT.md) for corresponding source and notices.

## Matrix Capability Registry

MCR 在本机 macOS 使用 `npm run mcr:accept` 完成离线验收。命令、当前门禁与历史规范的适用范围见 [MCR 操作手册](scripts/mcr/README.md)。

### Matrix Capability Registry UI

房间和空间的创建及详情使用 MCR Registry、Cell Widget V2 和会话内 Mock 协议状态。macOS 本机联合验收运行 `npm run mcr-widget:accept </dev/null`。集成架构、操作约定和 macOS 本地验收见 [MCR UI 集成文档](docs/mcr-ui-integration.md)。
