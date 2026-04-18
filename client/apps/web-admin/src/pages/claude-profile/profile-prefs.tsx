// 1:1 翻译自 claude-design-test01/components/profile.jsx: ProfilePrefs
// 偏好设置：语言 / 密度 / 每周起始日 / 通知时段

export function ProfilePrefs() {
  return (
    <div className="profile__card">
      <div className="profile__card-head">
        <h3>偏好设置</h3>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* 界面语言 */}
        <div>
          <label className="form-label" htmlFor="pref-lang">
            界面语言
          </label>
          <div id="pref-lang" className="segmented" style={{ width: 'fit-content' }}>
            {[
              { id: 'zh', name: '中文' },
              { id: 'en', name: 'English' },
            ].map((l) => (
              <button
                key={l.id}
                type="button"
                className={`segmented__btn${l.id === 'zh' ? ' segmented__btn--active' : ''}`}
              >
                {l.name}
              </button>
            ))}
          </div>
        </div>

        {/* 界面密度 */}
        <div>
          <label className="form-label" htmlFor="pref-density">
            界面密度
          </label>
          <div id="pref-density" className="segmented" style={{ width: 'fit-content' }}>
            {[
              { id: 'compact', name: '紧凑' },
              { id: 'default', name: '默认' },
              { id: 'comfortable', name: '宽松' },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                className={`segmented__btn${d.id === 'default' ? ' segmented__btn--active' : ''}`}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>

        {/* 每周起始日 */}
        <div>
          <label className="form-label" htmlFor="pref-week-start">
            每周起始日
          </label>
          <select id="pref-week-start" className="select" style={{ maxWidth: 200 }}>
            <option>星期一</option>
            <option>星期日</option>
          </select>
        </div>

        {/* 通知时段 */}
        <div>
          <label className="form-label" htmlFor="pref-quiet-start">
            通知免打扰时段
          </label>
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              fontSize: 13,
              color: 'var(--fg-muted)',
            }}
          >
            <input
              id="pref-quiet-start"
              className="input"
              style={{ width: 100 }}
              defaultValue="22:00"
            />
            <span>至</span>
            <input className="input" style={{ width: 100 }} defaultValue="08:00" />
          </div>
        </div>
      </div>
    </div>
  );
}
