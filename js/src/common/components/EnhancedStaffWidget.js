import Widget from 'flarum/extensions/afrux-forum-widgets-core/common/components/Widget';
import app from 'flarum/forum/app';
import LoadingIndicator from 'flarum/common/components/LoadingIndicator';
import avatar from 'flarum/common/helpers/avatar';
import Tooltip from 'flarum/common/components/Tooltip';
import Link from 'flarum/common/components/Link';

export default class EnhancedStaffWidget extends Widget {
  oninit(vnode) {
    super.oninit(vnode);
    this.loading = true;
    this.staffData = null;
  }

  oncreate(vnode) {
    this.loadStaffData();
  }

  async loadStaffData() {
    try {
      // Get settings
      const groupsConfig = JSON.parse(app.forum.attribute('enhancedStaffWidget.groups') || '[]');
      const customIcons = JSON.parse(app.forum.attribute('enhancedStaffWidget.customIcons') || '[]');
      const groupByRole = app.forum.attribute('enhancedStaffWidget.groupByRole') === '1';
      const showUsernames = app.forum.attribute('enhancedStaffWidget.showUsernames') === '1';

      if (!groupsConfig.length) {
        this.loading = false;
        m.redraw();
        return;
      }

      // Get all staff users from configured groups
      const groupIds = groupsConfig.map(g => g.id);
      const staffUsers = [];

      // Fetch users for each group
      for (const groupId of groupIds) {
        const users = await app.store.find('users', {
          filter: { group: groupId },
          page: { limit: 50 }
        });
        staffUsers.push(...users);
      }

      // Remove duplicates and sort by configured order
      const uniqueUsers = staffUsers.filter((user, index, self) => 
        index === self.findIndex(u => u.id() === user.id())
      );

      // Sort users based on group order and custom ordering
      const sortedUsers = uniqueUsers.sort((a, b) => {
        const aGroups = a.groups() || [];
        const bGroups = b.groups() || [];
        
        const aGroupConfig = groupsConfig.find(gc => 
          aGroups.some(ag => ag.id() === gc.id)
        );
        const bGroupConfig = groupsConfig.find(gc => 
          bGroups.some(bg => bg.id() === gc.id)
        );
        
        const aOrder = aGroupConfig?.order || 999;
        const bOrder = bGroupConfig?.order || 999;
        
        if (aOrder !== bOrder) {
          return aOrder - bOrder;
        }
        
        // Secondary sort by username
        return a.username().localeCompare(b.username());
      });

      this.staffData = {
        users: sortedUsers,
        groupByRole,
        customIcons,
        showUsernames
      };

      this.loading = false;
      m.redraw();
    } catch (error) {
      console.error('Error loading staff data:', error);
      this.loading = false;
      m.redraw();
    }
  }

  className() {
    return 'enhanced-staff-widget';
  }

  icon() {
    return 'fas fa-users-cog';
  }

  title() {
    return app.forum.attribute('enhancedStaffWidget.widgetTitle') || 
           app.translator.trans('enhanced-staff-widget.forum.widget_title');
  }

  content() {
    if (this.loading) {
      return <LoadingIndicator />;
    }

    if (!this.staffData || !this.staffData.users.length) {
      return <div className="no-staff">No staff members configured.</div>;
    }

    return (
      <div className="enhanced-staff-container">
        {this.renderStaffContent()}
      </div>
    );
  }

  renderStaffContent() {
    const { users, groupByRole, customIcons, showUsernames } = this.staffData;

    if (groupByRole) {
      return this.renderGroupedStaff(users, customIcons, showUsernames);
    } else {
      return this.renderFlatStaff(users, customIcons, showUsernames);
    }
  }

  renderGroupedStaff(users, customIcons, showUsernames) {
    // Group users by their primary role
    const groupedUsers = {};
    
    users.forEach(user => {
      const userGroups = user.groups() || [];
      if (userGroups.length > 0) {
        // Use the first group as primary role
        const primaryGroup = userGroups[0];
        const groupName = primaryGroup.nameSingular();
        
        if (!groupedUsers[groupName]) {
          groupedUsers[groupName] = [];
        }
        groupedUsers[groupName].push(user);
      }
    });

    return Object.entries(groupedUsers).map(([groupName, groupUsers]) => (
      <div className="staff-role-group" key={groupName}>
        <h4 className="role-title">{groupName}</h4>
        <div className="role-members">
          {groupUsers.map(user => this.renderStaffMember(user, customIcons, showUsernames))}
        </div>
      </div>
    ));
  }

  renderFlatStaff(users, customIcons, showUsernames) {
    return (
      <div className="staff-members-list">
        {users.map(user => this.renderStaffMember(user, customIcons, showUsernames))}
      </div>
    );
  }

  renderStaffMember(user, customIcons, showUsernames) {
    const customIcon = customIcons.find(icon => 
      icon.username && icon.username.toLowerCase() === user.username().toLowerCase()
    );

    return (
      <div className="enhanced-staff-member" key={user.id()}>
        <div className="member-avatar-container">
          <Tooltip text={user.displayName()}>
            <Link href={app.route.user(user)} className="member-link">
              {avatar(user, { className: 'staff-avatar' })}
            </Link>
          </Tooltip>
          {customIcon && customIcon.icon && (
            <div 
              className={`custom-icon-overlay ${customIcon.gradientAnimation ? 'animated-gradient' : ''}`}
              style={{
                background: customIcon.gradientAnimation ? 
                  this.generateAnimatedGradient(customIcon.color || '#3498db') :
                  `linear-gradient(45deg, ${customIcon.color || '#3498db'}, ${this.lightenColor(customIcon.color || '#3498db', 20)})`,
                ...(customIcon.gradientAnimation && {
                  backgroundSize: '300% 300%',
                  animation: 'gradientShift 3s ease infinite'
                })
              }}
            >
              <i className={customIcon.icon}></i>
            </div>
          )}
        </div>
        {showUsernames && (
          <div className="member-details">
            <Link href={app.route.user(user)} className="member-username">
              {user.username()}
            </Link>
          </div>
        )}
      </div>
    );
  }

  lightenColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
  }

  generateAnimatedGradient(baseColor) {
    const darker1 = this.lightenColor(baseColor, -30);
    const darker2 = this.lightenColor(baseColor, -15);
    const lighter1 = this.lightenColor(baseColor, 15);
    const lighter2 = this.lightenColor(baseColor, 30);
    
    return `linear-gradient(45deg, ${darker1}, ${darker2}, ${baseColor}, ${lighter1}, ${lighter2})`;
  }
}