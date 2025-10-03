import app from 'flarum/admin/app';
import registerWidget from '../common/registerWidget';
import EnhancedStaffSettingsPage from './components/EnhancedStaffSettingsPage';

app.initializers.add('flarum/enhanced-staff-widget', () => {
  registerWidget(app);
  app.extensionData.for('flarum-enhanced-staff-widget').registerPage(EnhancedStaffSettingsPage);
});