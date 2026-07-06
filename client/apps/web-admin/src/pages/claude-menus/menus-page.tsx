// 1:1 翻译自 prototype menus.jsx 中的 MenusPage
// className / inline style 全部保留 prototype 原样
// 数据源：useMenusPageData (adapters.ts) → useGetMenu → MSW / 真实后端

import { useEffect, useMemo, useState } from 'react';

import { ClaudeIcon } from '../../components/claude-icon';

import {
  buildUpdateCmd,
  menuVoToNode,
  useCreateMenu,
  useMenusPageData,
  useRemoveMenu,
  useUpdateMenu,
} from './adapters';
import { addChild, collectIds, findNodePath, genId, removeNode, updateNode } from './helpers';
import { MenuEditor } from './menu-editor';
import { MenuRow } from './menu-row';
import type { EditorMode, FlatMenuRow, MenuFormValue, MenuNode, MenuStatus } from './types';

type Lang = 'zh' | 'en';

const lang: Lang = 'zh';

export function ClaudeMenusPage() {
  // 服务端数据源
  const { menuTree: serverTree, isLoading } = useMenusPageData();
  const createMenu = useCreateMenu();
  const updateMenu = useUpdateMenu();
  const removeMenu = useRemoveMenu();

  // 本地树状态——服务端数据加载后初始化，之后乐观更新
  const [tree, setTree] = useState<MenuNode[]>([]);

  // 当服务端数据就绪或刷新后，同步到本地
  useEffect(() => {
    if (serverTree.length > 0) {
      setTree(serverTree);
    }
  }, [serverTree]);

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MenuStatus>('all');
  const [editor, setEditor] = useState<EditorMode | null>(null);

  const toggle = (id: string) => {
    const s = new Set(expanded);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    setExpanded(s);
  };
  const expandAll = () => setExpanded(collectIds(tree));
  const collapseAll = () => setExpanded(new Set());

  const matches = (n: MenuNode) => {
    if (statusFilter !== 'all' && n.status !== statusFilter) return false;
    if (!query) return true;
    const q = query.toLowerCase();
    return (n.name_zh + n.name_en + n.path + n.perm).toLowerCase().includes(q);
  };
  const filterTree = (nodes: MenuNode[]): MenuNode[] => {
    return nodes
      .map((n): MenuNode | null => {
        const kids = n.children ? filterTree(n.children) : null;
        const self = matches(n);
        if (self || kids?.length) {
          const resolvedChildren = kids?.length ? kids : (n.children ?? undefined);
          return { ...n, children: resolvedChildren };
        }
        return null;
      })
      .filter((n): n is MenuNode => n !== null);
  };
  const viewTree = query || statusFilter !== 'all' ? filterTree(tree) : tree;

  // Stats
  const stats = useMemo(() => {
    const s = { total: 0, groups: 0, menus: 0, actions: 0, disabled: 0 };
    const walk = (nodes: MenuNode[]) => {
      for (const n of nodes) {
        s.total++;
        if (n.type === 'group') s.groups++;
        else if (n.type === 'action') s.actions++;
        else s.menus++;
        if (n.status !== 'active') s.disabled++;
        if (n.children) walk(n.children);
      }
    };
    walk(tree);
    return s;
  }, [tree]);

  // Flatten with depth for render
  const flatRows: FlatMenuRow[] = [];
  const walk = (nodes: MenuNode[], depth = 0) => {
    for (const n of nodes) {
      flatRows.push({ ...n, depth });
      if (n.children && expanded.has(n.id)) walk(n.children, depth + 1);
    }
  };
  walk(viewTree);

  // Editor handlers
  const openCreate = () => setEditor({ mode: 'create' });
  const openEdit = (node: MenuNode) => setEditor({ mode: 'edit', node });
  const openAddChild = (parent: MenuNode) => setEditor({ mode: 'child', parent });
  const closeEditor = () => setEditor(null);

  const handleSave = async (data: MenuFormValue) => {
    if (!editor) return;

    if (editor.mode === 'create') {
      // 调 API 创建顶级菜单，服务端返回后 invalidate query，useEffect 重新同步
      const created = await createMenu.create(data, null);
      // 乐观更新：立即追加到本地树（映射成 MenuNode 格式）
      setTree((prev) => [...prev, menuVoToNode(created)]);
    } else if (editor.mode === 'edit') {
      const cmd = buildUpdateCmd(data);
      const updated = await updateMenu.mutateAsync({ id: editor.node.id, cmd });
      // 乐观更新：更新对应节点
      setTree((prev) => updateNode(prev, editor.node.id, menuVoToNode(updated)));
    } else if (editor.mode === 'child') {
      const created = await createMenu.create(data, editor.parent.id);
      // 乐观更新：将新节点追加到父节点下
      setTree((prev) => addChild(prev, editor.parent.id, menuVoToNode(created)));
      setExpanded((prev) => new Set([...prev, editor.parent.id]));
    }

    setEditor(null);
  };

  const handleDelete = async (node: MenuNode) => {
    const msg =
      lang === 'zh'
        ? `确定删除「${node.name_zh}」${node.children ? '及其全部子项' : ''}?此操作不可撤销。`
        : `Delete "${node.name_en}"${node.children ? ' and all descendants' : ''}? This cannot be undone.`;
    if (!window.confirm(msg)) return;
    await removeMenu.remove(node.id);
    // 乐观更新：本地立即移除
    setTree((prev) => removeNode(prev, node.id));
  };

  const handleToggleStatus = async (node: MenuNode) => {
    const newStatus = node.status === 'active' ? 'disabled' : 'active';
    const cmd = buildUpdateCmd({ ...node, status: newStatus });
    await updateMenu.mutateAsync({ id: node.id, cmd });
    // 乐观更新：本地立即切换状态
    setTree((prev) => updateNode(prev, node.id, { status: newStatus }));
  };

  const handleDuplicate = (node: MenuNode) => {
    // 复制只做本地克隆（不调 API），与原 prototype 行为保持一致
    const clone: MenuNode = JSON.parse(JSON.stringify(node));
    const reid = (n: MenuNode) => {
      n.id = genId();
      n.name_zh += ' 副本';
      n.name_en += ' (copy)';
      if (n.children) n.children.forEach(reid);
    };
    reid(clone);
    const path = findNodePath(tree, node.id);
    if (!path) return;
    if (path.length === 1) {
      setTree((prev) => [...prev, clone]);
    } else {
      const parent = path[path.length - 2];
      if (parent) setTree((prev) => addChild(prev, parent.id, clone));
    }
  };

  return (
    <div className="page page-enter">
      <div className="page__crumbs">
        <span>{lang === 'zh' ? '系统设置' : 'System'}</span>
        <ClaudeIcon name="chevron_right" size={12} />
        <span>{lang === 'zh' ? '菜单管理' : 'Menu Management'}</span>
      </div>
      <div className="page__header">
        <div>
          <h1 className="page__title">{lang === 'zh' ? '菜单管理' : 'Menu Management'}</h1>
          <p className="page__desc">
            {lang === 'zh'
              ? '维护整个系统的菜单、分组与按钮级权限标识'
              : 'Manage system menus, groups and action-level permission keys'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn--secondary" onClick={collapseAll}>
            <ClaudeIcon name="chevron_up" size={13} /> {lang === 'zh' ? '全部收起' : 'Collapse all'}
          </button>
          <button type="button" className="btn btn--secondary" onClick={expandAll}>
            <ClaudeIcon name="chevron_down" size={13} /> {lang === 'zh' ? '全部展开' : 'Expand all'}
          </button>
          <button type="button" className="btn btn--primary" onClick={openCreate}>
            <ClaudeIcon name="plus" size={13} /> {lang === 'zh' ? '新建菜单' : 'New menu'}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <div className="stat">
          <div className="stat__label">
            <ClaudeIcon name="list" size={13} /> {lang === 'zh' ? '菜单项总数' : 'Total items'}
          </div>
          <div className="stat__value" style={{ fontSize: 24 }}>
            {isLoading ? '…' : stats.total}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">
            <ClaudeIcon name="org" size={13} /> {lang === 'zh' ? '分组' : 'Groups'}
          </div>
          <div className="stat__value" style={{ fontSize: 24 }}>
            {isLoading ? '…' : stats.groups}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">
            <ClaudeIcon name="board" size={13} />{' '}
            {lang === 'zh' ? '菜单 / 按钮' : 'Menus / Actions'}
          </div>
          <div className="stat__value" style={{ fontSize: 24 }}>
            {isLoading ? '…' : stats.menus}
            <span style={{ fontSize: 16, color: 'var(--fg-subtle)', fontWeight: 400 }}>
              {' '}
              + {isLoading ? '…' : stats.actions}
            </span>
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">
            <ClaudeIcon name="lock" size={13} /> {lang === 'zh' ? '未启用' : 'Inactive'}
          </div>
          <div
            className="stat__value"
            style={{ fontSize: 24, color: stats.disabled > 0 ? 'var(--warning)' : undefined }}
          >
            {isLoading ? '…' : stats.disabled}
          </div>
        </div>
      </div>

      <div className="card">
        <div
          style={{
            padding: '12px 20px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <div className="input-wrap" style={{ flex: 1, minWidth: 220 }}>
            <ClaudeIcon name="search" />
            <input
              className="input input--with-icon"
              style={{ width: '100%' }}
              placeholder={
                lang === 'zh' ? '搜索菜单名、路径、权限标识…' : 'Search name, path, permission key…'
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            className="select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | MenuStatus)}
          >
            <option value="all">{lang === 'zh' ? '全部状态' : 'All status'}</option>
            <option value="active">{lang === 'zh' ? '启用' : 'Active'}</option>
            <option value="disabled">{lang === 'zh' ? '停用' : 'Disabled'}</option>
            <option value="hidden">{lang === 'zh' ? '隐藏' : 'Hidden'}</option>
          </select>
        </div>

        <div style={{ overflow: 'auto' }}>
          <table className="table menu-table">
            <thead>
              <tr>
                <th style={{ minWidth: 320 }}>{lang === 'zh' ? '菜单名称' : 'Name'}</th>
                <th>{lang === 'zh' ? '类型' : 'Type'}</th>
                <th>{lang === 'zh' ? '路径' : 'Path'}</th>
                <th>{lang === 'zh' ? '权限标识' : 'Permission key'}</th>
                <th style={{ width: 72 }}>{lang === 'zh' ? '排序' : 'Order'}</th>
                <th>{lang === 'zh' ? '状态' : 'Status'}</th>
                <th style={{ textAlign: 'right', width: 160 }}>
                  {lang === 'zh' ? '操作' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td
                    colSpan={7}
                    style={{ padding: 40, textAlign: 'center', color: 'var(--fg-subtle)' }}
                  >
                    {lang === 'zh' ? '加载中…' : 'Loading…'}
                  </td>
                </tr>
              )}
              {!isLoading &&
                flatRows.map((row) => (
                  <MenuRow
                    key={row.id}
                    row={row}
                    lang={lang}
                    expanded={expanded}
                    toggle={toggle}
                    onEdit={openEdit}
                    onAddChild={openAddChild}
                    onDelete={handleDelete}
                    onToggleStatus={handleToggleStatus}
                    onDuplicate={handleDuplicate}
                  />
                ))}
              {!isLoading && flatRows.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    style={{ padding: 40, textAlign: 'center', color: 'var(--fg-subtle)' }}
                  >
                    {lang === 'zh' ? '没有匹配的菜单项' : 'No menu items match'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            padding: '10px 20px',
            borderTop: '1px solid var(--border)',
            fontSize: 12,
            color: 'var(--fg-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>
            {lang === 'zh' ? `共 ${flatRows.length} 项` : `${flatRows.length} items shown`}
          </span>
          <span>{lang === 'zh' ? '支持拖拽排序' : 'Drag to reorder'}</span>
        </div>
      </div>

      {editor && (
        <MenuEditor editor={editor} lang={lang} onSave={handleSave} onClose={closeEditor} />
      )}
    </div>
  );
}
