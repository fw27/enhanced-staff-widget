<?php

namespace Flarum\EnhancedStaffWidget;

use Flarum\Extend;

return [
    (new Extend\Frontend('forum'))
        ->js(__DIR__.'/js/dist/forum.js')
        ->css(__DIR__.'/less/forum.less'),
        
    (new Extend\Frontend('admin'))
        ->js(__DIR__.'/js/dist/admin.js')
        ->css(__DIR__.'/less/admin.less'),
        
    new Extend\Locales(__DIR__.'/locale'),
    
    (new Extend\Settings())
        ->serializeToForum('enhancedStaffWidget.groups', 'enhanced-staff-widget.groups')
        ->serializeToForum('enhancedStaffWidget.customIcons', 'enhanced-staff-widget.custom-icons')
        ->serializeToForum('enhancedStaffWidget.groupByRole', 'enhanced-staff-widget.group-by-role')
        ->serializeToForum('enhancedStaffWidget.showUsernames', 'enhanced-staff-widget.show-usernames')
        ->serializeToForum('enhancedStaffWidget.widgetTitle', 'enhanced-staff-widget.widget-title'),
];