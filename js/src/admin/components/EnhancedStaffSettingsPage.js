import ExtensionPage from 'flarum/components/ExtensionPage';
import Button from 'flarum/common/components/Button';
import Select from 'flarum/common/components/Select';
import LoadingIndicator from 'flarum/common/components/LoadingIndicator';
import EnhancedStaffWidget from '../../common/components/EnhancedStaffWidget';
import app from 'flarum/admin/app';
import saveSettings from 'flarum/admin/utils/saveSettings';

export default class EnhancedStaffSettingsPage extends ExtensionPage {
  oninit(vnode) {
    super.oninit(vnode);
    
    this.loading = true;
    this.groups = [];
    this.selectedGroups = [];
    this.customIcons = [];
    this.previewData = null;
    
    // Load existing settings
    try {
      this.selectedGroups = JSON.parse(this.setting('enhanced-staff-widget.groups')() || '[]');
      this.customIcons = JSON.parse(this.setting('enhanced-staff-widget.custom-icons')() || '[]');
    } catch (e) {
      this.selectedGroups = [];
      this.customIcons = [];
    }
    
    // Ensure custom icons have all properties
    this.customIcons = this.customIcons.map(icon => ({
      username: icon.username || '',
      icon: icon.icon || '',
      color: icon.color || '#3498db',
      gradientAnimation: icon.gradientAnimation || false
    }));
    
    // Fetch groups and users
    this.loadData();
  }

  loadData() {
    Promise.all([
      app.store.find('groups'),
      app.store.find('users', { filter: { q: '' }, page: { limit: 100 } })
    ]).then(([groups, users]) => {
      this.groups = groups.filter(g => g.id() !== '2'); // Exclude guest group
      this.allUsers = users;
      this.loading = false;
      this.updatePreview();
      m.redraw();
    });
  }

  updatePreview() {
    if (!this.selectedGroups.length) {
      this.previewData = null;
      return;
    }

    const groupIds = this.selectedGroups.map(g => g.id);
    const staffUsers = this.allUsers.filter(user => {
      const userGroups = user.groups();
      return userGroups && userGroups.some(group => groupIds.includes(group.id()));
    });

    // Sort by custom order
    const sortedUsers = [...staffUsers].sort((a, b) => {
      const orderA = this.selectedGroups.find(g => 
        a.groups().some(ug => ug.id() === g.id)
      )?.order || 999;
      const orderB = this.selectedGroups.find(g => 
        b.groups().some(ug => ug.id() === g.id)
      )?.order || 999;
      return orderA - orderB;
    });

    this.previewData = {
      users: sortedUsers,
      groupByRole: this.setting('enhanced-staff-widget.group-by-role')() === '1',
      customIcons: this.customIcons,
      showUsernames: this.setting('enhanced-staff-widget.show-usernames')() === '1'
    };
  }

  content() {
    if (this.loading) {
      return <LoadingIndicator />;
    }

    const groupOptions = {};
    this.groups.forEach(group => {
      groupOptions[group.id()] = group.nameSingular();
    });

    return (
      <div className="container enhanced-staff-widget-admin">
        <div className="row">
          <div className="col-md-8">
            <div className="section">
              <h3>{app.translator.trans('enhanced-staff-widget.admin.settings.title')}</h3>
              
              {/* Widget Title */}
              <div className="form-group">
                <label>{app.translator.trans('enhanced-staff-widget.admin.settings.widget_title')}</label>
                <input
                  type="text"
                  className="FormControl"
                  placeholder="Our Staff"
                  bidi={this.setting('enhanced-staff-widget.widget-title')}
                  onchange={() => this.updatePreview()}
                />
                <p className="helpText">{app.translator.trans('enhanced-staff-widget.admin.settings.widget_title_help')}</p>
              </div>

              {/* Display Options */}
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={this.setting('enhanced-staff-widget.group-by-role')() === '1'}
                    onchange={(e) => {
                      this.setting('enhanced-staff-widget.group-by-role')(e.target.checked ? '1' : '0');
                      this.updatePreview();
                      m.redraw();
                    }}
                  />
                  {' '}{app.translator.trans('enhanced-staff-widget.admin.settings.group_by_role')}
                </label>
                <p className="helpText">{app.translator.trans('enhanced-staff-widget.admin.settings.group_by_role_help')}</p>
              </div>

              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={this.setting('enhanced-staff-widget.show-usernames')() === '1'}
                    onchange={(e) => {
                      this.setting('enhanced-staff-widget.show-usernames')(e.target.checked ? '1' : '0');
                      this.updatePreview();
                      m.redraw();
                    }}
                  />
                  {' '}{app.translator.trans('enhanced-staff-widget.admin.settings.show_usernames')}
                </label>
                <p className="helpText">{app.translator.trans('enhanced-staff-widget.admin.settings.show_usernames_help')}</p>
              </div>

              {/* Groups Configuration */}
              <div className="form-group">
                <h4>{app.translator.trans('enhanced-staff-widget.admin.settings.groups_title')}</h4>
                <p className="helpText">{app.translator.trans('enhanced-staff-widget.admin.settings.groups_help')}</p>
                
                <div className="selected-groups">
                  {this.selectedGroups.map((groupConfig, index) => (
                    <div className="group-config-item" key={index}>
                      <Select
                        value={groupConfig.id}
                        options={groupOptions}
                        onchange={(groupId) => {
                          this.selectedGroups[index].id = groupId;
                          this.setting('enhanced-staff-widget.groups')(JSON.stringify(this.selectedGroups));
                          this.updatePreview();
                        }}
                      />
                      <input
                        type="number"
                        className="FormControl order-input"
                        placeholder="Order"
                        value={groupConfig.order}
                        onchange={(e) => {
                          this.selectedGroups[index].order = parseInt(e.target.value) || 0;
                          this.setting('enhanced-staff-widget.groups')(JSON.stringify(this.selectedGroups));
                          this.updatePreview();
                        }}
                      />
                      <Button
                        className="Button Button--danger"
                        icon="fas fa-times"
                        onclick={() => {
                          this.selectedGroups.splice(index, 1);
                          this.setting('enhanced-staff-widget.groups')(JSON.stringify(this.selectedGroups));
                          this.updatePreview();
                        }}
                      >
                        {app.translator.trans('enhanced-staff-widget.admin.settings.remove_group')}
                      </Button>
                    </div>
                  ))}
                </div>

                <Button
                  className="Button Button--primary"
                  icon="fas fa-plus"
                  onclick={() => {
                    this.selectedGroups.push({ id: this.groups[0]?.id() || '1', order: this.selectedGroups.length });
                    this.setting('enhanced-staff-widget.groups')(JSON.stringify(this.selectedGroups));
                    this.updatePreview();
                  }}
                >
                  {app.translator.trans('enhanced-staff-widget.admin.settings.add_group')}
                </Button>
              </div>

              {/* Custom Icons */}
              <div className="form-group">
                <h4>{app.translator.trans('enhanced-staff-widget.admin.settings.custom_icons_title')}</h4>
                <p className="helpText">{app.translator.trans('enhanced-staff-widget.admin.settings.custom_icons_help')}</p>
                
                <div className="custom-icons">
                  {this.customIcons.map((iconConfig, index) => (
                    <div className="icon-config-item" key={index}>
                      <input
                        type="text"
                        className="FormControl username-input"
                        placeholder={app.translator.trans('enhanced-staff-widget.admin.settings.username')}
                        value={iconConfig.username}
                        onchange={(e) => {
                          this.customIcons[index].username = e.target.value;
                          this.setting('enhanced-staff-widget.custom-icons')(JSON.stringify(this.customIcons));
                          this.updatePreview();
                        }}
                      />
                      <input
                        type="text"
                        className="FormControl icon-input"
                        placeholder={app.translator.trans('enhanced-staff-widget.admin.settings.icon_class_placeholder')}
                        value={iconConfig.icon}
                        onchange={(e) => {
                          this.customIcons[index].icon = e.target.value;
                          this.setting('enhanced-staff-widget.custom-icons')(JSON.stringify(this.customIcons));
                          this.updatePreview();
                        }}
                      />
                      <input
                        type="color"
                        className="FormControl color-input"
                        value={iconConfig.color || '#3498db'}
                        onchange={(e) => {
                          this.customIcons[index].color = e.target.value;
                          this.setting('enhanced-staff-widget.custom-icons')(JSON.stringify(this.customIcons));
                          this.updatePreview();
                        }}
                      />
                      <label className="gradient-checkbox">
                        <input
                          type="checkbox"
                          checked={iconConfig.gradientAnimation || false}
                          onchange={(e) => {
                            this.customIcons[index].gradientAnimation = e.target.checked;
                            this.setting('enhanced-staff-widget.custom-icons')(JSON.stringify(this.customIcons));
                            this.updatePreview();
                          }}
                        />
                        Gradient
                      </label>
                      <Button
                        className="Button Button--danger"
                        icon="fas fa-times"
                        onclick={() => {
                          this.customIcons.splice(index, 1);
                          this.setting('enhanced-staff-widget.custom-icons')(JSON.stringify(this.customIcons));
                          this.updatePreview();
                        }}
                      />
                    </div>
                  ))}
                </div>

                <Button
                  className="Button Button--primary"
                  icon="fas fa-plus"
                  onclick={() => {
                    this.customIcons.push({ username: '', icon: '', color: '#3498db', gradientAnimation: false });
                    this.setting('enhanced-staff-widget.custom-icons')(JSON.stringify(this.customIcons));
                  }}
                >
                  {app.translator.trans('enhanced-staff-widget.admin.settings.add_custom_icon')}
                </Button>
              </div>

              {/* Save Button */}
              <div className="form-group">
                <Button
                  className="Button Button--primary"
                  onclick={() => this.saveSettings()}
                  loading={this.saving}
                >
                  {app.translator.trans('enhanced-staff-widget.admin.settings.save_settings')}
                </Button>
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="section preview-section">
              <h4>{app.translator.trans('enhanced-staff-widget.admin.settings.preview_title')}</h4>
              {this.renderPreview()}
            </div>
          </div>
        </div>
      </div>
    );
  }

  renderPreview() {
    if (!this.previewData || !this.previewData.users.length) {
      return (
        <div className="preview-placeholder">
          {app.translator.trans('enhanced-staff-widget.admin.settings.no_groups_selected')}
        </div>
      );
    }

    // Create a mock widget for preview
    return (
      <div className="widget-preview">
        <div className="widget">
          <div className="widget-header">
            <i className="fas fa-users-cog"></i>
            <span className="widget-title">
              {this.setting('enhanced-staff-widget.widget-title')() || app.translator.trans('enhanced-staff-widget.forum.widget_title')}
            </span>
          </div>
          <div className="widget-content">
            {this.renderPreviewContent()}
          </div>
        </div>
      </div>
    );
  }

  renderPreviewContent() {
    const { users, groupByRole, customIcons, showUsernames } = this.previewData;

    if (groupByRole) {
      // Group users by their roles
      const groupedUsers = {};
      users.forEach(user => {
        const userGroups = user.groups();
        if (userGroups && userGroups.length > 0) {
          const primaryGroup = userGroups[0];
          const groupName = primaryGroup.nameSingular();
          if (!groupedUsers[groupName]) {
            groupedUsers[groupName] = [];
          }
          groupedUsers[groupName].push(user);
        }
      });

      return Object.entries(groupedUsers).map(([groupName, groupUsers]) => (
        <div className="staff-group" key={groupName}>
          <h5 className="group-title">{groupName}</h5>
          <div className="group-members">
            {groupUsers.map(user => this.renderPreviewUser(user, customIcons, showUsernames))}
          </div>
        </div>
      ));
    } else {
      // Flat list
      return (
        <div className="staff-members">
          {users.map(user => this.renderPreviewUser(user, customIcons, showUsernames))}
        </div>
      );
    }
  }

  renderPreviewUser(user, customIcons, showUsernames) {
    const customIcon = customIcons.find(icon => 
      icon.username.toLowerCase() === user.username().toLowerCase()
    );

    return (
      <div className="staff-member-preview" key={user.id()}>
        <div className="member-avatar">
          <img src={user.avatarUrl()} alt={user.displayName()} />
          {customIcon && customIcon.icon && (
            <i className={`custom-icon ${customIcon.icon}`}></i>
          )}
        </div>
        {showUsernames && (
          <div className="member-name">{user.username()}</div>
        )}
      </div>
    );
  }

  saveSettings() {
    this.saving = true;
    
    const settings = {
      'enhanced-staff-widget.groups': this.setting('enhanced-staff-widget.groups')(),
      'enhanced-staff-widget.custom-icons': this.setting('enhanced-staff-widget.custom-icons')(),
      'enhanced-staff-widget.group-by-role': this.setting('enhanced-staff-widget.group-by-role')(),
      'enhanced-staff-widget.show-usernames': this.setting('enhanced-staff-widget.show-usernames')(),
      'enhanced-staff-widget.widget-title': this.setting('enhanced-staff-widget.widget-title')(),
    };

    saveSettings(settings)
      .then(() => {
        this.saving = false;
        app.alerts.show({ type: 'success' }, app.translator.trans('core.admin.basics.saved_message'));
        m.redraw();
      })
      .catch(() => {
        this.saving = false;
        m.redraw();
      });
  }
}