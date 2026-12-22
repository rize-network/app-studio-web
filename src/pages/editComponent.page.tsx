import React, { useState } from 'react';
import { View, Text, Vertical, Horizontal } from 'app-studio';
import { EditComponent } from '../components/EditComponent';

export const EditComponentPage = () => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedElement, setSelectedElement] = useState<HTMLElement | null>(
    null
  );

  const handleSelect = (id: string, element: HTMLElement) => {
    setSelectedId(id);
    setSelectedElement(element);
  };

  const handleClose = () => {
    setSelectedId(null);
    setSelectedElement(null);
  };

  const renderSelectable = (
    id: string,
    label: string,
    color: string,
    extraLabel?: string
  ) => {
    const isSelected = selectedId === id;
    return (
      <View
        id={id}
        width="240px"
        height="160px"
        backgroundColor={color}
        borderRadius="12px"
        padding="24px"
        position="relative"
        onClick={(e: React.MouseEvent<HTMLElement>) => {
          e.stopPropagation();
          handleSelect(id, e.currentTarget as HTMLElement);
        }}
        borderWidth={3}
        borderStyle="solid"
        borderColor={isSelected ? 'color-black' : 'transparent'}
        boxShadow={isSelected ? '0 4px 20px rgba(0,0,0,0.15)' : 'none'}
        cursor="pointer"
        transition="all 0.2s"
      >
        <Text fontWeight="bold" color="white" fontSize="20px">
          {label}
        </Text>
        <Text color="white" opacity={0.9} marginTop="8px" fontSize="14px">
          {extraLabel || 'Click to Edit'}
        </Text>
      </View>
    );
  };

  // Define custom toolbars for specific examples
  const actionTools = [
    { id: 'save', icon: 'save', actionOnly: true },
    { id: 'duplicate', icon: 'copy', actionOnly: true },
    { id: 'info', icon: 'info', actionOnly: true },
    { id: 'delete', icon: 'trash', special: true, actionOnly: true },
  ];

  const mediaTools = [
    { id: 'replace', icon: 'refresh-cw', actionOnly: true },
    { id: 'crop', icon: 'crop' },
    { id: 'filter', icon: 'sliders' },
    { id: 'download', icon: 'download', special: true, actionOnly: true },
  ];

  const textTools = [
    { id: 'rewrite', icon: 'pencil', label: 'Rewrite', actionOnly: true },
    { id: 'style', icon: 'palette', label: 'Style' },
    { id: 'info', icon: 'info', actionOnly: true },
  ];

  // Logic to determine props based on selected ID
  const getComponentProps = (id: string) => {
    switch (id) {
      // FLOATING EXAMPLES
      case 'float-std':
        return { variant: 'floating' as const, items: textTools };
      case 'float-action':
        return { variant: 'floating' as const, items: actionTools };
      case 'float-top':
        return {
          variant: 'floating' as const,
          side: 'top' as const,
          items: textTools,
        };
      case 'float-bottom':
        return {
          variant: 'floating' as const,
          side: 'bottom' as const,
          items: textTools,
        };

      // OVERLAY EXAMPLES
      case 'overlay-std':
        return { variant: 'overlay' as const, items: textTools };
      case 'overlay-media':
        return { variant: 'overlay' as const, items: mediaTools };
      case 'overlay-minimal':
        return {
          variant: 'overlay' as const,
          items: [actionTools[0], actionTools[3]],
        };

      default:
        return {};
    }
  };

  return (
    <Vertical
      width="100%"
      minHeight="100vh"
      backgroundColor="color-gray-50"
      color="color-black"
      padding="60px"
      onClick={handleClose}
      gap={60}
      paddingBottom="120px"
    >
      <Vertical gap={16}>
        <Text fontSize="48px" fontWeight="800" letterSpacing="-1px">
          EditComponent Configuration
        </Text>
        <Text color="color-gray-500" fontSize="20px">
          Explore different modes and configurations. Click any element to see
          the behavior.
        </Text>
      </Vertical>

      {/* SECTION 1: FLOATING */}
      <Vertical gap={24}>
        <Text fontSize="24px" fontWeight="bold">
          1. Floating Context (Default)
        </Text>
        <Horizontal gap={40} flexWrap="wrap" alignItems="flex-start">
          {renderSelectable(
            'float-std',
            'Standard Text',
            '#3B82F6',
            'Two actions and a panel'
          )}
          {renderSelectable(
            'float-action',
            'Action Buttons',
            '#10B981',
            'Custom icons, No form by default'
          )}
          {renderSelectable(
            'float-top',
            'Outside Top',
            '#F59E0B',
            'Horizontal toolbar above element'
          )}
          {renderSelectable(
            'float-bottom',
            'Outside Bottom',
            '#6366F1',
            'Horizontal toolbar below element'
          )}
        </Horizontal>
      </Vertical>

      {/* SECTION 2: OVERLAY */}
      <Vertical gap={24}>
        <Text fontSize="24px" fontWeight="bold">
          2. Overlay Context (Inside)
        </Text>
        <Horizontal gap={40} flexWrap="wrap" alignItems="flex-start">
          {renderSelectable(
            'overlay-std',
            'Standard Overlay',
            '#8B5CF6',
            'Default tools, Horizontal layout'
          )}
          {renderSelectable(
            'overlay-media',
            'Media Editor',
            '#EF4444',
            'Custom media tools, opens "Crop"'
          )}
          {renderSelectable(
            'overlay-minimal',
            'Minimal (No Form)',
            '#EC4899',
            'Save/Delete icons only'
          )}
        </Horizontal>
      </Vertical>

      {/* Render at root level */}
      {selectedElement && selectedId && (
        <EditComponent
          targetElement={selectedElement}
          onClose={handleClose}
          renderPanel={(id) => <Text>Options of "{id}" go here.</Text>}
          // Determine props dynamically based on the ID selected
          {...getComponentProps(selectedId)}
          onToolAction={(toolId) => {
            alert(`Callback triggered for tool: ${toolId}`);
          }}
        />
      )}
    </Vertical>
  );
};

export default EditComponentPage;
