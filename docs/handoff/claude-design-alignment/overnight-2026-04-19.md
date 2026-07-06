# Claude Design Port · 整夜推进汇报（2026-04-19 凌晨）

> 分支：`feat/claude-design-port`
> 起始 commit：`39443a1b`
> 结束 commit：`29e41b07` + announcements agent 的最后 commit（凌晨 3 点前应该到）

---

## 洋哥睡前给的目标

1. 全屏下页面宽高不跟随浏览器 → **修**
2. 右上角布局/主题切换器 → **换成 meta-build 的 / 融合** + 溢出问题
3. 业务页面接上真实后端接口
4. 登录页 + 通知公告 + 微信页 1:1 翻译 desktop 源码
5. Header tab 显示问题
6. 优先级：UI > 功能 > 架构约束 > review

---

## 完成清单

### 一、基础设施修复

| 项 | commit | 备注 |
|----|--------|------|
| `.app` 满屏（fixed+inset+100dvh） | `749d1b0a` | html/body/#root 一起加 height:100%，position:fixed 脱离父级 |
| Tweaks 切换器融合 5 维度 | `d2750124` + `24a76471` | Style / Layout / **ColorMode** / Scale / Language |
| Tweaks 布局切换器溢出 → select | `749d1b0a` | 5 个 preset 横向 overflow 改下拉 |
| MSW handlers 补缺 | `24a76471` | `GET /roles/:id/menus`、`GET /roles/:id/members`、`GET /users/:id/roles` |
| Header tab icon 动态派生 | `7dc14caf` | 不再写死 building，按 menu.icon + idx 轮询 |

### 二、业务页对接真实 API（orval hook + MSW）

全部通过 adapter 层做字段映射，页面 JSX 基本零改动。

| 页 | commit | 数据源 | 说明 |
|----|--------|--------|------|
| Dashboard | `87619478` | `useGetDept` + `useGetUser` | totalMembers 取 totalElements，bar chart v 用 sortOrder |
| Members | `c9b95e4c` | `useGetUser` + `useGetDept` | 25 条 mock 用户完整渲染；头像 color 按 id hash |
| Roles | `49f569e0` | `useGetRole` + `useGetMenu` + 手写 roles/:id/menus fetch | 权限矩阵从 API 派生 |
| Menus | `95d127b7` + `29e41b07` | `useGetMenu` + 新增 `useUpdateMenu` / `useRemoveMenu` | 补了 MSW PUT handler；adapter 加 useMemo 解死循环 |

### 三、desktop prototype 1:1 翻译

按 `/Users/ocean/Desktop/claude-design-test01/components/*.jsx` 照抄 DOM 结构 + CSS class。

| 页 | commit | 源 prototype | 状态 |
|----|--------|-------------|------|
| Auth 登录/注册/忘密/改密 | `69bcb2e6` | `auth.jsx`（单文件 4 view） | 密码登录 OK，其他 toast 占位（后端未开放） |
| Announcements 通知公告 | `d2d1cc1e` + `761ed6ae` | `announcements_list/editor/data.jsx` | 对接 notices 全套 CRUD |
| Wechat 微信绑定 | `23f3b48d` | 无 prototype，用 Claude tokens 新做 | 公众号 / 小程序两张卡片 |
| Profile 个人资料 | `29e41b07` | `profile.jsx` | 5 个 tab：个人信息/账号/偏好/会话/改密 |

用户菜单下拉加入"个人资料"入口。

---

## 已验证（Playwright 1440x900 截图在 `.playwright-mcp/`）

| 截图 | 页 | 状态 |
|------|----|------|
| 01-dashboard.png | /dashboard（初版） | OK |
| 02-notices-wide.png | /notices（宽屏验证） | OK |
| 03-dashboard-after-fix.png | /dashboard（满屏后） | OK，满屏 |
| 04-tweaks-popover.png | tweaks 5 维度 | OK |
| 05-members.png | /system/members | OK，25 条真实数据 |
| 06-roles.png | /system/roles（有 loading issue） | 初次有 react 循环错误 |
| 07-roles.png | /system/roles（修 announcements import 后） | OK |
| 08-menus.png | /system/menus（有死循环错误） | 初次 Maximum update depth |
| 09-notices.png | /notices | OK，24 条公告真实数据 |
| 10-wechat.png | /settings/wechat-bind | OK |
| 11-auth-login.png | /auth/login | OK |
| 12-after-login.png | admin 登录后 dashboard | OK |
| 13-rail.png | claude-rail preset | OK |
| 14-dark-inset.png | dark mode + claude-inset | **部分生效，见下** |
| 15-profile.png | /profile | OK |
| 16-user-menu.png | 用户菜单下拉 | OK |

---

## 遗留问题（明早可视优先级处理）

### ✅ Dark mode 已修复（commit `0d3702e5`）
- Claude prototype 的 tokens.css 本来有 `[data-theme="midnight"]` 深色色板，但 meta-build StyleProvider 加的是 `data-theme-color-mode="dark"`，两套 attribute 对不上
- 修法：在 `tokens.css` 加一段 `[data-theme-color-mode="dark"]`，复用 midnight 数值覆盖 30 个核心 token（bg/fg/border/brand/success/warning/danger/info/glass 等）
- 任何 style（claude-warm / slate）叠加 dark mode 都能正常切换

### 🟡 `/roles/:id` 成员数、权限数显示 0
- 列表只能从 `useGetRole` 拿 RoleVo 本身字段，menus/members count 需要逐个 fetch 或在后端聚合
- 修法：要么 MSW 在 /api/v1/roles 列表里补 `menuCount` `memberCount`，要么前端 loop fetch（慢）

### 🟡 `/notices/$id.tsx` 旧路由未清理
- 新 `AnnouncementsModule` 用 view state 管理 detail，`$id.tsx` 仍指向旧组件
- 修法：删掉 `$id.tsx`；或改成重定向到 `/notices?edit=$id`

### 🟡 Lint 180 errors
- 全是 1:1 抄 prototype 留下的 style warning 升级（noSvgWithoutTitle / useTemplate / noArrayIndexKey）
- 不阻塞运行；修法：`biome --fix --unsafe`（风险可控，就是给 svg 加 `<title>`、模板字符串、key 改为 stable id）

### 🟡 Register / Forgot-password 后端接口未开
- auth 页 UI 完整（三步向导），submit 时 toast 占位
- 后端有了对应 endpoint 就能直接 uncomment 对接代码

### 🟡 登录页右上角"切换主题"按钮
- 当前是个 toggle，但点击需要多次切 light/dark 循环（实际只有两档）
- 体验上可改成图标（日月）单击切换，不是文字按钮

---

## 架构对齐情况

### 已遵守
- ✅ orval hook 优先，缺的手写 `fetch` + `useQuery`，不写 xhr
- ✅ adapter 模式隔离 API ↔ 页面字段，页面 JSX 零改动
- ✅ 保留 `data/claude-demo-data.ts` 的 STRINGS / PERM_CATALOG（作为 UI 字典）
- ✅ 3 个 claude preset 共享 `ClaudeTweaksButton`，消除重复
- ✅ 所有 CSS 用 Claude prototype 原生 class（.app / .card / .panel / .segmented / .tweaks__*）

### 待补
- ⏸ `docs/rules/`：可以新增一条 "adapter 层保持引用稳定必须用 useMemo"（menus 死循环教训）
- ⏸ `docs/adr/`：Claude Design 的 dark mode 方案决策（要么 port prototype 色板，要么 skip dark 只保 light）
- ⏸ `pnpm lint` 全绿化需要单独 cleanup task

---

## 明早验收建议步骤

1. `cd client && pnpm dev` → 浏览器打开 `localhost:5173`
2. 默认应该直接到 /dashboard（MSW mock 已登录态）；如果跳登录，用 `admin` + 任意密码
3. 逐个访问 5 个业务页：dashboard / members / roles / menus / notices / profile / wechat-bind
4. 点右上角调色板 → 切 3 个 style（橙/灰/蓝）/ 5 个 preset（inset/mix/claude-*）
5. 查看 `.playwright-mcp/*.png` 截图回顾
6. 跑 `pnpm check:types` → 应该 exit 0
7. 发现问题直接 issue 给下一次 session

---

## 当前 commit 历史（最近 15 条）

```
0d3702e5 fix(claude-port): 桥接 meta-build StyleProvider 与 Claude dark tokens
761ed6ae feat(claude-port): announcements detail + editor
d2d1cc1e feat(claude-port): announcements list 1:1 翻译 + 对接
0427d0fe docs(claude-port): 整夜推进 handoff（给洋哥明早看）
29e41b07 fix(claude-port): menus adapter 加 useMemo 解死循环
69bcb2e6 feat(claude-port): auth 登录/注册/忘密/改密页 1:1 翻译 + 对接
23f3b48d feat(claude-port): wechat 绑定页用 Claude Design 风格重做
7dc14caf fix(claude-port): header tab icon 按 menu.icon 动态派生
749d1b0a fix(claude-port): 强化满屏 + 修布局切换器溢出
24a76471 fix(claude-port): 收尾三件事（响应式高度 + tweaks light/dark + MSW 补缺）
95d127b7 feat(claude-port): menus 对接真实 API
49f569e0 feat(claude-port): roles 对接真实 API
c9b95e4c feat(claude-port): members 对接真实 API
87619478 feat(claude-port): dashboard 对接真实 API
d2750124 feat(claude-port): 三个 claude-* preset 共享融合调色板菜单
```

---

🦄 — 小灵犀
