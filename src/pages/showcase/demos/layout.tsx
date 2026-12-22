import React, { useState } from 'react';
import { Center, Horizontal, Text, Vertical, View } from 'app-studio';
import { GripVertical } from 'lucide-react';
import { AspectRatio } from 'src/components/AspectRatio/AspectRatio';
import { Button } from 'src/components/Button/Button';
import { Card } from 'src/components/Card/Card';
import { DragAndDrop } from 'src/components/DragAndDrop/DragAndDrop';
import { TextField } from 'src/components/Form/TextField/TextField';
import { KeyboardAvoidingView } from 'src/components/KeyboardAvoidingView';
import { PageHeader } from 'src/components/PageHeader/PageHeader';
import { PageLayout } from 'src/components/PageLayout';
import { Resizable } from 'src/components/Resizable/Resizable';
import { Separator } from 'src/components/Separator/Separator';
import { SplashScreen } from 'src/components/SplashScreen';

const Block = ({ children }: { children?: React.ReactNode }) => (
  <Center
    minWidth={44}
    minHeight={36}
    paddingHorizontal={12}
    borderRadius={8}
    backgroundColor="color-blue-100"
    color="color-blue-900"
    fontSize={13}
    fontWeight="600"
  >
    {children}
  </Center>
);

/** Something the size of a phone, to put a screen in. */
const Frame = ({ children }: { children: React.ReactNode }) => (
  <View
    position="relative"
    width={210}
    height={220}
    borderWidth={1}
    borderStyle="solid"
    borderColor="color-gray-300"
    borderRadius={14}
    overflow="hidden"
    backgroundColor="color-white"
  >
    {children}
  </View>
);

const CardDemo = () => (
  <Card
    variant="outlined"
    header={<Text fontWeight="700">Team plan</Text>}
    footer={
      <Button isAuto size="sm" variant="outline">
        Change plan
      </Button>
    }
    views={{ header: { paddingBottom: 4 } }}
  >
    <Text fontSize={14}>Eight seats, renewed on 15 January.</Text>
  </Card>
);

const ResizableDemo = () => (
  <View
    width="100%"
    height={190}
    borderWidth={1}
    borderStyle="solid"
    borderColor="color-gray-200"
    borderRadius={10}
    overflow="hidden"
  >
    <Resizable>
      <Resizable.Panel id="files" defaultSize="32%" minSize={80}>
        <Vertical
          padding={14}
          gap={6}
          height="100%"
          backgroundColor="color-gray-50"
        >
          <Text fontWeight="700" fontSize={13}>
            Files
          </Text>
          <Text fontSize={13}>index.tsx</Text>
          <Text fontSize={13}>theme.ts</Text>
        </Vertical>
      </Resizable.Panel>
      <Resizable.Handle id="split" withVisualIndicator />
      <Resizable.Panel id="editor" defaultSize="68%" minSize={120}>
        <Vertical padding={14} gap={6}>
          <Text fontWeight="700" fontSize={13}>
            Preview
          </Text>
          <Text fontSize={13} color="color-gray-600">
            Focus the handle, then press ← or →.
          </Text>
        </Vertical>
      </Resizable.Panel>
    </Resizable>
  </View>
);

function DragAndDropDemo() {
  const [items, setItems] = useState(['Research', 'Design', 'Build']);
  return (
    <View width="100%" maxWidth={240}>
      <DragAndDrop
        items={items}
        onChange={setItems}
        renderItem={(item: string) => (
          <Horizontal
            gap={8}
            alignItems="center"
            padding={10}
            marginBottom={6}
            borderWidth={1}
            borderStyle="solid"
            borderColor="color-gray-200"
            borderRadius={8}
            backgroundColor="color-white"
            fontSize={14}
          >
            <GripVertical size={15} />
            {item}
          </Horizontal>
        )}
      />
    </View>
  );
}

const PageHeaderDemo = () => (
  <View width="100%">
    <PageHeader
      title="Invoices"
      description="Everything you sent this year."
      action={<Button isAuto>New invoice</Button>}
    />
  </View>
);

const PageLayoutDemo = () => (
  <Frame>
    <PageLayout
      safe={false}
      header={
        <Text padding={12} fontWeight="700" fontSize={14}>
          Messages
        </Text>
      }
      footer={
        <View padding={10}>
          <Button size="sm">Write</Button>
        </View>
      }
    >
      <Vertical padding={10} gap={8}>
        {['Ada', 'Grace', 'Edsger', 'Barbara', 'Alan'].map((name) => (
          <Text
            key={name}
            padding={10}
            borderRadius={8}
            fontSize={13}
            backgroundColor="color-gray-100"
          >
            {name}
          </Text>
        ))}
      </Vertical>
    </PageLayout>
  </Frame>
);

const HorizontalDemo = () => (
  <Horizontal gap={10}>
    <Block>One</Block>
    <Block>Two</Block>
    <Block>Three</Block>
  </Horizontal>
);

const VerticalDemo = () => (
  <Vertical gap={8}>
    <Block>One</Block>
    <Block>Two</Block>
    <Block>Three</Block>
  </Vertical>
);

const CenterDemo = () => (
  <Center
    width={200}
    height={110}
    borderRadius={10}
    backgroundColor="color-gray-100"
  >
    <Block>Center</Block>
  </Center>
);

const AspectRatioDemo = () => (
  <View width={220}>
    <AspectRatio ratio={16 / 9}>
      <Center
        width="100%"
        height="100%"
        borderRadius={10}
        backgroundColor="color-blue-100"
        color="color-blue-900"
        fontWeight="700"
      >
        16 : 9
      </Center>
    </AspectRatio>
  </View>
);

const SeparatorDemo = () => (
  <Vertical width={220} gap={12}>
    <Button size="sm" variant="outline">
      Continue with email
    </Button>
    <Separator label="or" />
    <Button size="sm" variant="outline">
      Use a passkey
    </Button>
  </Vertical>
);

const KeyboardAvoidingViewDemo = () => (
  <Frame>
    <KeyboardAvoidingView behavior="padding">
      <Vertical padding={14} gap={12}>
        <Text fontWeight="700" fontSize={14}>
          Reply
        </Text>
        <TextField label="Message" placeholder="Say hello" />
      </Vertical>
    </KeyboardAvoidingView>
  </Frame>
);

function SplashScreenDemo() {
  const [loaded, setLoaded] = useState(true);
  const [run, setRun] = useState(0);
  return (
    <Frame>
      <Center height="100%">
        <Button
          isAuto
          size="sm"
          onClick={() => {
            setLoaded(false);
            setRun(run + 1);
            window.setTimeout(() => setLoaded(true), 1300);
          }}
        >
          Restart the app
        </Button>
      </Center>
      {run > 0 && (
        <SplashScreen
          key={run}
          isLoaded={loaded}
          logo={
            <Text fontSize={22} fontWeight="800">
              Atlas
            </Text>
          }
        />
      )}
    </Frame>
  );
}

export const demos: Record<string, React.ComponentType> = {
  Card: CardDemo,
  Resizable: ResizableDemo,
  DragAndDrop: DragAndDropDemo,
  PageHeader: PageHeaderDemo,
  PageLayout: PageLayoutDemo,
  Horizontal: HorizontalDemo,
  Vertical: VerticalDemo,
  Center: CenterDemo,
  AspectRatio: AspectRatioDemo,
  Separator: SeparatorDemo,
  KeyboardAvoidingView: KeyboardAvoidingViewDemo,
  SplashScreen: SplashScreenDemo,
};
