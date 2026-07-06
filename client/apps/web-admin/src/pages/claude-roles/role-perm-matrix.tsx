// PermissionMatrix + TriCheckbox —— 从 prototype roles.jsx 767~944 行 1:1 移植
// className / inline style 严格保留
// 数据源：真实菜单派生的 PermModule[]（由父组件 via `catalog` prop 注入）

import { useState } from 'react';
import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';
import { actionLabel, countGranted, countTotalActions, expandGrant, findFeature } from './helpers';
import type { Lang, PermFeature, PermModule, RoleGrants, TriState } from './types';

interface TriCheckboxProps {
  state: TriState;
  onClick?: () => void;
  disabled?: boolean;
}

export function TriCheckbox({ state, onClick, disabled }: TriCheckboxProps) {
  return (
    <button
      type="button"
      className={'tri-check tri-check--' + state + (disabled ? ' tri-check--disabled' : '')}
      onClick={onClick}
      disabled={disabled}
    >
      {state === 'all' && <Icon name="check" size={11} />}
      {state === 'some' && <div className="tri-check__dash" />}
    </button>
  );
}

interface PermissionMatrixProps {
  catalog: PermModule[];
  grants: RoleGrants;
  setGrants?: (g: RoleGrants) => void;
  lang: Lang;
  t: typeof STRINGS.zh;
  readOnly?: boolean;
}

export function PermissionMatrix({
  catalog,
  grants,
  setGrants,
  lang,
  t,
  readOnly,
}: PermissionMatrixProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(catalog.map((m) => m.id)));
  const [query, setQuery] = useState('');

  const toggleModule = (id: string) => {
    const s = new Set(expanded);
    s.has(id) ? s.delete(id) : s.add(id);
    setExpanded(s);
  };
  const expandAll = () => setExpanded(new Set(catalog.map((m) => m.id)));
  const collapseAll = () => setExpanded(new Set());

  const totalActions = countTotalActions(catalog);
  const granted = countGranted(grants, catalog);

  const q = query.toLowerCase();
  const isMatch = (f: PermFeature, m: PermModule) =>
    !q || (f.name_zh + f.name_en + m.name_zh + m.name_en).toLowerCase().includes(q);

  const getFeatActions = (featureId: string) => expandGrant(featureId, grants[featureId], catalog);
  const setFeatActions = (featureId: string, actions: string[]) => {
    if (readOnly || !setGrants) return;
    const next: RoleGrants = { ...grants };
    if (!actions.length) {
      delete next[featureId];
    } else {
      const feat = findFeature(featureId, catalog);
      next[featureId] = feat && actions.length === feat.actions.length ? ['*'] : actions;
    }
    setGrants(next);
  };

  // Select ALL in module
  const moduleState = (m: PermModule): TriState => {
    let total = 0;
    let on = 0;
    for (const f of m.children) {
      total += f.actions.length;
      on += getFeatActions(f.id).length;
    }
    return on === 0 ? 'none' : on === total ? 'all' : 'some';
  };
  const toggleModuleAll = (m: PermModule) => {
    if (readOnly || !setGrants) return;
    const state = moduleState(m);
    const next: RoleGrants = { ...grants };
    for (const f of m.children) {
      if (state === 'all') delete next[f.id];
      else next[f.id] = ['*'];
    }
    setGrants(next);
  };

  const featState = (f: PermFeature): TriState => {
    const on = getFeatActions(f.id).length;
    return on === 0 ? 'none' : on === f.actions.length ? 'all' : 'some';
  };

  return (
    <div className="card" style={{ padding: 0 }}>
      <div className="perm-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>
            <Icon name="key" size={13} /> {t.role_permissions}
          </h3>
          <span className="perm-counter">
            <strong>{granted}</strong> / {totalActions} {t.perm_granted.toLowerCase()}
          </span>
          <div className="perm-progress">
            <div
              className="perm-progress__fill"
              style={{ width: `${Math.round((granted / totalActions) * 100)}%` }}
            />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="input-wrap">
            <Icon name="search" />
            <input
              className="input input--with-icon input--sm"
              style={{ width: 220 }}
              placeholder={t.perm_search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={expandAll}>
            <Icon name="chevron_down" size={11} /> {t.perm_expand}
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={collapseAll}>
            <Icon name="chevron_up" size={11} /> {t.perm_collapse}
          </button>
          {!readOnly && (
            <>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                style={{ color: 'var(--danger)' }}
                onClick={() => setGrants?.({})}
              >
                <Icon name="x" size={11} /> {lang === 'zh' ? '清空' : 'Clear all'}
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  const all: RoleGrants = {};
                  for (const m of catalog) for (const f of m.children) all[f.id] = ['*'];
                  setGrants?.(all);
                }}
              >
                <Icon name="check_double" size={11} /> {lang === 'zh' ? '全部授权' : 'Grant all'}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="perm-matrix">
        {catalog.map((m) => {
          const visible = m.children.filter((f) => isMatch(f, m));
          if (!visible.length) return null;
          const ms = moduleState(m);
          const isOpen = expanded.has(m.id) || !!q;
          return (
            <div key={m.id} className="perm-module">
              <div className="perm-module__head">
                <button
                  type="button"
                  className="perm-module__toggle"
                  onClick={() => toggleModule(m.id)}
                >
                  <Icon
                    name="chevron_right"
                    size={12}
                    style={{
                      transition: 'transform 180ms',
                      transform: isOpen ? 'rotate(90deg)' : 'none',
                    }}
                  />
                </button>
                <div className="perm-module__icon">
                  <Icon name={m.icon as never} size={13} />
                </div>
                <div className="perm-module__name">{lang === 'zh' ? m.name_zh : m.name_en}</div>
                <div className="perm-module__count">
                  {(() => {
                    let on = 0;
                    let total = 0;
                    for (const f of m.children) {
                      total += f.actions.length;
                      on += getFeatActions(f.id).length;
                    }
                    return `${on}/${total}`;
                  })()}
                </div>
                <TriCheckbox state={ms} onClick={() => toggleModuleAll(m)} disabled={readOnly} />
              </div>

              {isOpen && (
                <div className="perm-module__body">
                  <table className="perm-table">
                    <thead>
                      <tr>
                        <th style={{ width: '40%' }}>{lang === 'zh' ? '功能' : 'Feature'}</th>
                        <th style={{ width: 80 }}>{t.perm_select_all}</th>
                        <th>{lang === 'zh' ? '动作' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((f) => {
                        const curr = getFeatActions(f.id);
                        const fs = featState(f);
                        return (
                          <tr key={f.id}>
                            <td>
                              <div style={{ fontWeight: 500, fontSize: 13 }}>
                                {lang === 'zh' ? f.name_zh : f.name_en}
                              </div>
                              <div
                                style={{
                                  fontSize: 11,
                                  color: 'var(--fg-subtle)',
                                  fontFamily: 'var(--font-mono)',
                                  marginTop: 2,
                                }}
                              >
                                {f.id}
                              </div>
                            </td>
                            <td>
                              <TriCheckbox
                                state={fs}
                                disabled={readOnly}
                                onClick={() =>
                                  setFeatActions(f.id, fs === 'all' ? [] : f.actions.slice())
                                }
                              />
                            </td>
                            <td>
                              <div className="action-chips">
                                {f.actions.map((a) => {
                                  const on = curr.includes(a);
                                  return (
                                    <button
                                      key={a}
                                      type="button"
                                      className={
                                        'action-chip' +
                                        (on ? ' action-chip--on' : '') +
                                        (readOnly ? ' action-chip--readonly' : '')
                                      }
                                      disabled={readOnly}
                                      onClick={() => {
                                        const next = on
                                          ? curr.filter((x) => x !== a)
                                          : [...curr, a];
                                        setFeatActions(f.id, next);
                                      }}
                                    >
                                      {on && <Icon name="check" size={10} />}
                                      {actionLabel(a, lang)}
                                    </button>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
