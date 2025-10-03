import app from 'flarum/forum/app';
import registerWidget from '../common/registerWidget';

app.initializers.add('flarum/enhanced-staff-widget', () => {
  registerWidget(app);
});