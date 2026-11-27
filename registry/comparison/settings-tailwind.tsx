import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './shadcn/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './shadcn/select';
import { Switch } from './shadcn/switch';
import './tailwind.css';

export function Screen({
  appearance,
  onAppearanceChange,
  notifications,
  onNotificationsChange,
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Settings</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <label id="appearance-label">Appearance</label>
        <Select value={appearance} onValueChange={onAppearanceChange}>
          <SelectTrigger aria-labelledby="appearance-label">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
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
