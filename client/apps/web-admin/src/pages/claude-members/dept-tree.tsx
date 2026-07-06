// 1:1 移植自 claude-design-test01/components/members.jsx: DepartmentsPane
// 部门管理 tab 的部门树视图

import { useMemo, type ReactElement } from 'react';

import { ClaudeIcon, type ClaudeIconName } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';

import type { DepartmentWithCount, Lang, Member } from './types';

type T = typeof STRINGS.zh;

interface DepartmentsPaneProps {
  t: T;
  lang: Lang;
  departments: DepartmentWithCount[];
  members: Member[];
  onNew: (parent: DepartmentWithCount | null) => void;
  onEdit: (d: DepartmentWithCount) => void;
  onDelete: (d: DepartmentWithCount) => void;
}

export function DepartmentsPane({
  t,
  lang,
  departments,
  members,
  onNew,
  onEdit,
  onDelete,
}: DepartmentsPaneProps) {
  // Build tree
  const childrenMap = useMemo(() => {
    const map = new Map<string, DepartmentWithCount[]>();
    for (const d of departments) {
      const p = d.parent || '_top';
      if (!map.has(p)) map.set(p, []);
      map.get(p)!.push(d);
    }
    return map;
  }, [departments]);

  const renderNode = (node: DepartmentWithCount, depth: number): ReactElement => {
    const kids = childrenMap.get(node.id) || [];
    const leader = members.find((m) => m.id === node.leader_id);
    const iconName: ClaudeIconName = depth === 0 ? 'org' : depth === 1 ? 'building' : 'users';
    return (
      <div key={node.id} className="dept-tree-node" style={{ marginLeft: depth * 16 }}>
        <div className="dept-tree-row">
          <ClaudeIcon name={iconName} size={14} style={{ color: 'var(--brand)' }} />
          <div className="dept-tree-row__main">
            <div className="dept-tree-row__name">
              {lang === 'zh' ? node.name_zh : node.name_en}
              <span className="dept-tree-row__count">
                {node.count} {lang === 'zh' ? '人' : ''}
              </span>
            </div>
            <div className="dept-tree-row__meta">
              {leader
                ? lang === 'zh'
                  ? `负责人:${leader.name_zh}`
                  : `Lead: ${leader.name_en}`
                : lang === 'zh'
                  ? '未指定负责人'
                  : 'No lead'}
            </div>
          </div>
          <div className="dept-tree-row__acts">
            <button className="btn btn--ghost btn--sm" onClick={() => onNew(node)}>
              <ClaudeIcon name="plus" size={12} /> {t.add_sub_dept}
            </button>
            <button className="btn btn--ghost btn--sm" onClick={() => onEdit(node)}>
              <ClaudeIcon name="edit" size={12} /> {t.edit}
            </button>
            {node.id !== 'root' && (
              <button
                className="btn btn--ghost btn--sm btn--icon"
                onClick={() => onDelete(node)}
                style={{ color: 'var(--danger)' }}
              >
                <ClaudeIcon name="lock" size={12} />
              </button>
            )}
          </div>
        </div>
        {kids.map((k) => renderNode(k, depth + 1))}
      </div>
    );
  };

  const roots = childrenMap.get('_top') || [];
  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>
            {lang === 'zh' ? '部门结构' : 'Department tree'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--fg-subtle)', marginTop: 2 }}>
            {lang === 'zh'
              ? `共 ${departments.length} 个部门`
              : `${departments.length} departments`}
          </div>
        </div>
        <button
          className="btn btn--primary"
          style={{ marginLeft: 'auto' }}
          onClick={() => onNew(null)}
        >
          <ClaudeIcon name="plus" size={13} /> {t.new_dept}
        </button>
      </div>
      {roots.map((r) => renderNode(r, 0))}
    </div>
  );
}
