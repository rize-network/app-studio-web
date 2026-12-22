import React, { useState } from 'react';
import { Horizontal, Text, View } from 'app-studio';
import { Sidebar } from 'src/components/Sidebar/Sidebar';
import { HomeIcon, FolderIcon, SettingsIcon } from 'src/components/Icon/Icon';

const pages = [
  { label: 'Overview', icon: <HomeIcon widthHeight={18} /> },
  { label: 'Projects', icon: <FolderIcon widthHeight={18} />, badge: 3 },
  { label: 'Settings', icon: <SettingsIcon widthHeight={18} /> },
];

export function SidebarExample() {
  const [page, setPage] = useState('Overview');
  return (
    <Horizontal height={280} width="100%" overflow="hidden">
      <Sidebar fixed={false} size="sm">
        <Sidebar.Header>
          <Text fontWeight="bold">Workspace</Text>
        </Sidebar.Header>
        <Sidebar.Content>
          {pages.map((item) => (
            <Sidebar.Item
              key={item.label}
              {...item}
              isActive={page === item.label}
              onClick={() => setPage(item.label)}
            />
          ))}
        </Sidebar.Content>
      </Sidebar>
      <View flex={1} padding={24}>
        <Text role="status">Current page: {page}</Text>
      </View>
    </Horizontal>
  );
}
