import Widgets from 'flarum/extensions/afrux-forum-widgets-core/common/extend/Widgets';
import EnhancedStaffWidget from './components/EnhancedStaffWidget';

export default function (app) {
  new Widgets()
    .add({
      key: 'enhancedStaffWidget',
      component: EnhancedStaffWidget,
      isUnique: true,
      placement: 'end',
      position: 1,
      isDisabled: () => {
        return !app.forum.attribute('canSearchUsers');
      },
    })
    .extend(app, 'flarum-enhanced-staff-widget');
}