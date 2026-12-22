import React, { useState } from 'react';
import {
  Center,
  CountUp,
  Draw,
  Horizontal,
  Presence,
  SharedLayout,
  Stagger,
  Text,
  TextRoller,
  Typewriter,
  Vertical,
  View,
} from 'app-studio';
import { Background } from 'src/components/Background/Background';
import { Button } from 'src/components/Button/Button';
import { Selector } from 'src/components/Form/Selector/Selector';
import { Gradient } from 'src/components/Gradient/Gradient';
import { Title } from 'src/components/Title/Title';

/** The demo starts over when the button is pressed. */
function Replay({
  children,
  label = 'Replay',
}: {
  children: React.ReactNode;
  label?: string;
}) {
  const [run, setRun] = useState(0);
  return (
    <Vertical gap={14} alignItems="center" width="100%">
      <React.Fragment key={run}>{children}</React.Fragment>
      <Button isAuto size="sm" variant="ghost" onClick={() => setRun(run + 1)}>
        {label}
      </Button>
    </Vertical>
  );
}

const plans = ['Monthly', 'Yearly', 'Lifetime'];
function SharedLayoutDemo() {
  const [plan, setPlan] = useState(plans[0]);
  return (
    <SharedLayout>
      <Horizontal
        gap={4}
        padding={4}
        borderRadius={12}
        backgroundColor="color-gray-100"
        role="group"
        aria-label="Billing"
      >
        {plans.map((item) => (
          <View
            key={item}
            as="button"
            type="button"
            aria-pressed={item === plan}
            onClick={() => setPlan(item)}
            position="relative"
            border="none"
            padding="10px 18px"
            borderRadius={9}
            backgroundColor="transparent"
            color="color-gray-900"
            fontFamily="inherit"
            fontSize={14}
            fontWeight="600"
            cursor="pointer"
          >
            {item === plan && (
              <View
                layoutId="billing-marker"
                position="absolute"
                inset={0}
                borderRadius={9}
                backgroundColor="color-white"
                boxShadow="0 1px 3px rgba(15, 23, 42, .18)"
              />
            )}
            <View as="span" position="relative">
              {item}
            </View>
          </View>
        ))}
      </Horizontal>
    </SharedLayout>
  );
}

function PresenceDemo() {
  const [shown, setShown] = useState(true);
  return (
    <Vertical gap={14} alignItems="center">
      <Center height={64}>
        <Presence show={shown} enter="pop" exit="fadeUp">
          <Center
            width={150}
            height={60}
            borderRadius={12}
            backgroundColor="theme-primary"
            color="color-white"
            fontWeight="700"
          >
            Still here
          </Center>
        </Presence>
      </Center>
      <Button
        isAuto
        size="sm"
        variant="outline"
        onClick={() => setShown(!shown)}
      >
        {shown ? 'Remove it' : 'Bring it back'}
      </Button>
    </Vertical>
  );
}

const StaggerDemo = () => (
  <Replay>
    <Stagger
      enter="fadeUp"
      step={70}
      display="flex"
      gap={8}
      alignItems="flex-end"
      height={72}
    >
      {[28, 46, 38, 60, 52, 70].map((height, index) => (
        <View
          key={index}
          width={22}
          height={height}
          borderRadius={6}
          backgroundColor="theme-primary"
        />
      ))}
    </Stagger>
  </Replay>
);

const TypewriterDemo = () => (
  <Replay>
    <Typewriter
      text="Ship the part people notice."
      speed={38}
      reserveSpace
      fontSize={18}
      fontWeight="700"
    />
  </Replay>
);

const TextRollerDemo = () => (
  <Horizontal gap={6} fontSize={20} fontWeight="700" alignItems="center">
    <Text>Made for</Text>
    <TextRoller
      items={['web', 'iOS', 'Android'].map((name) => (
        <Text key={name} color="theme-primary">
          {name}
        </Text>
      ))}
      interval={1800}
      fitWidth
    />
  </Horizontal>
);

const CountUpDemo = () => (
  <Replay>
    <CountUp
      to={12480}
      separator
      trigger="mount"
      fontSize={34}
      fontWeight="800"
      letterSpacing="-0.02em"
      fontVariantNumeric="tabular-nums"
    />
  </Replay>
);

const DrawDemo = () => (
  <Replay>
    <svg
      width="120"
      height="72"
      viewBox="0 0 120 72"
      fill="none"
      stroke="var(--theme-primary)"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <Draw>
        <path d="M6 58 L30 34 L50 48 L78 14 L114 38" />
      </Draw>
    </svg>
  </Replay>
);

const TitleDemo = () => (
  <Replay>
    <Title
      level={3}
      centered
      highlightText="everywhere"
      highlightStyle="underline"
      highlightColor="theme-primary"
      highlightTypewriter
    >
      One headline, everywhere
    </Title>
  </Replay>
);

const effects = ['Aurora', 'Meteors', 'Ripples', 'Grid'] as const;
function BackgroundDemo() {
  const [effect, setEffect] = useState<string>('Aurora');
  return (
    <Vertical gap={12} width="100%">
      <Selector
        size="sm"
        aria-label="Background effect"
        value={effect}
        onChange={(value: string) => setEffect(value)}
        options={effects.map((value) => ({ label: value, value }))}
      />
      <View
        position="relative"
        width="100%"
        height={170}
        borderRadius={12}
        overflow="hidden"
        backgroundColor="color-gray-900"
      >
        {effect === 'Aurora' && (
          <Background.Aurora width="100%" height="100%" />
        )}
        {effect === 'Meteors' && (
          <Background.Meteors number={14} width="100%" height="100%" />
        )}
        {effect === 'Ripples' && (
          <Background.Ripples rippleCount={4} maxSize={180} />
        )}
        {effect === 'Grid' && <Background.Grid width="100%" height="100%" />}
      </View>
    </Vertical>
  );
}

const GradientDemo = () => (
  <Gradient
    type="linear"
    direction="to-right"
    from="color-blue-600"
    to="color-emerald-400"
    animate
    width={220}
    height={110}
    borderRadius={12}
  />
);

export const demos: Record<string, React.ComponentType> = {
  SharedLayout: SharedLayoutDemo,
  Presence: PresenceDemo,
  Stagger: StaggerDemo,
  Typewriter: TypewriterDemo,
  TextRoller: TextRollerDemo,
  CountUp: CountUpDemo,
  Draw: DrawDemo,
  Title: TitleDemo,
  Background: BackgroundDemo,
  Gradient: GradientDemo,
};
