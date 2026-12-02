import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './shadcn/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './shadcn/select';
import { Switch } from './shadcn/switch';
import './tailwind-settings.css';

export function Screen({
  mode,
  appearance,
  onAppearanceChange,
  notifications,
  onNotificationsChange,
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  return (
    <Card inert={pickerOpen}>
      <CardHeader>
        <CardTitle>Settings</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <label id="appearance-label">Appearance</label>
        <Select
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          value={appearance}
          onValueChange={onAppearanceChange}
        >
          <SelectTrigger aria-labelledby="appearance-label">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={mode} aria-label="Appearance">
            <SelectItem value="system">System</SelectItem>
            <SelectItem value="light">Light</SelectItem>
            <SelectItem value="dark">Dark</SelectItem>
          </SelectContent>
        </Select>
        <label className="flex gap-2" htmlFor="notifications">
          <Switch
            id="notifications"
            checked={notifications}
            onCheckedChange={onNotificationsChange}
          />
          Notifications
        </label>
      </CardContent>
    </Card>
  );
}
