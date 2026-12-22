import React, { useMemo, useEffect, useRef } from 'react';
import { View, Horizontal, useInView } from 'app-studio';
import { Button } from '../../Button/Button';
import { ChevronIcon } from '../../Icon/Icon';
import {
  CarouselProps,
  CarouselSlideProps,
  CarouselContentProps,
  CarouselItemProps,
  CarouselPreviousProps,
  CarouselNextProps,
} from './Carousel.props';
import { useCarouselState } from './Carousel.state';
import {
  IndicatorStyles,
  ActiveIndicatorStyles,
  NavigationButtonStyles,
  getDefaultCarouselStyles,
} from './Carousel.style';
import { CarouselContext, useCarouselContext } from './Carousel.context';
import { MotionScope, useComponentMotion } from 'src/design-system/motion';

// Defines the individual slide component within the carousel, responsible for rendering its content and managing its active state.
export const CarouselSlide: React.FC<CarouselSlideProps> = ({
  children,
  isActive,
  index,
  views,
  ...props
}) => {
  return (
    <View
      flexShrink={0}
      width="100%"
      height="100%"
      role="group"
      aria-roledescription="slide"
      aria-hidden={!isActive || undefined}
      data-state={isActive ? 'active' : 'inactive'}
      {...views}
      {...props}
    >
      {children}
    </View>
  );
};
export const CarouselPreviousComponent: React.FC<CarouselPreviousProps> = ({
  views,
  children,
  ...props
}) => {
  const {
    goToPrevious,
    canGoPrevious,
    styles: globalStyles,
  } = useCarouselContext();
  const defaultStyles = getDefaultCarouselStyles().prevButton;
  const mergedStyles = {
    ...defaultStyles,
    ...globalStyles?.prevButton,
    ...views?.prevButton,
  };
  return (
    <Button
      aria-label="Previous slide"
      onClick={() => goToPrevious()}
      isDisabled={!canGoPrevious}
      {...(mergedStyles as any)}
      {...props}
    >
      {children ?? <ChevronIcon orientation="left" widthHeight={16} />}
    </Button>
  );
};
export const CarouselNextComponent: React.FC<CarouselNextProps> = ({
  views,
  children,
  ...props
}) => {
  const { goToNext, canGoNext, styles: globalStyles } = useCarouselContext();
  const defaultStyles = getDefaultCarouselStyles().nextButton;
  const mergedStyles = {
    ...defaultStyles,
    ...globalStyles?.nextButton,
    ...views?.nextButton,
  };
  return (
    <Button
      aria-label="Next slide"
      onClick={() => goToNext()}
      isDisabled={!canGoNext}
      {...(mergedStyles as any)}
      {...props}
    >
      {children ?? <ChevronIcon orientation="right" widthHeight={16} />}
    </Button>
  );
};
export const CarouselItemComponent: React.FC<CarouselItemProps> = ({
  children,
  views,
  ...props
}) => {
  const {
    registerSlide,
    unregisterSlide,
    styles: globalStyles,
  } = useCarouselContext();
  const slideIdRef = useRef<number | null>(null);
  useEffect(() => {
    const id = registerSlide();
    slideIdRef.current = id;
    return () => {
      if (slideIdRef.current !== null) {
        unregisterSlide(slideIdRef.current);
      }
    };
  }, [registerSlide, unregisterSlide]);
  const defaultStyles = getDefaultCarouselStyles().item;
  const mergedStyles = {
    ...defaultStyles,
    ...globalStyles?.item,
    ...views?.item,
  };
  return (
    <View
      role="group"
      aria-roledescription="slide"
      {...mergedStyles}
      {...props}
    >
      {children}
    </View>
  );
};
export const CarouselContentComponent: React.FC<CarouselContentProps> = ({
  children,
  views,
  style,
  ...props
}) => {
  const {
    currentIndex,
    styles: globalStyles,
    contentId,
  } = useCarouselContext();
  const { reduced } = useComponentMotion();
  const defaultStyles = getDefaultCarouselStyles();
  const mergedContentStyles = {
    ...defaultStyles.content,
    ...globalStyles?.content,
    ...views?.content,
  };
  const mergedInnerStyles = {
    ...defaultStyles.innerContainer,
    ...globalStyles?.innerContainer,
    ...views?.innerContainer,
  };
  const translateX = `-${currentIndex * 100}%`;
  return (
    <View
      {...mergedContentStyles}
      {...props}
      style={{ ...mergedContentStyles?.style, ...style }}
      id={contentId}
      aria-live="polite"
    >
      <View
        {...mergedInnerStyles}
        transition={
          reduced
            ? false
            : { duration: 'slow', ease: 'out', properties: ['transform'] }
        }
        style={{
          ...mergedInnerStyles?.style,
          transform: `translate3d(${translateX}, 0, 0)`,
        }}
      >
        {children}
      </View>
    </View>
  );
};
export const CarouselView: React.FC<CarouselProps> = ({
  children,
  defaultActiveIndex = 0,
  activeIndex: controlledActiveIndex,
  onChange,
  showNavigation = true,
  navigationPosition = 'inside',
  prevButton,
  nextButton,
  showIndicators = true,
  indicatorPosition = 'bottom',
  indicatorVariant = 'dot',
  autoPlay = false,
  autoPlayInterval = 3000,
  pauseOnHover = true,
  infinite = true,
  direction = 'horizontal',
  transitionDuration = 360,
  disableMotion = false,
  views,
  stepIndices,
  themeMode: elementMode,
  ...props
}) => {
  const { ref: inViewRef, inView } = useInView({
    once: false,
    threshold: 0.05,
  });
  const {
    active: motionActive,
    reduced,
    transition,
  } = useComponentMotion(disableMotion);
  const slides = useMemo(() => {
    return React.Children.toArray(children);
  }, [children]);
  const carouselState = useCarouselState({
    defaultActiveIndex,
    activeIndex: controlledActiveIndex,
    onChange,
    autoPlay,
    autoPlayInterval,
    pauseOnHover,
    infinite,
    totalSlides: slides.length,
    stepIndices,
    motionActive: motionActive && inView,
  });
  const {
    activeIndex,
    totalSlides,
    goToSlide,
    nextSlide,
    prevSlide,
    handleMouseEnter,
    handleMouseLeave,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
  } = carouselState;
  const renderNavigation = () => {
    if (!showNavigation) return null;
    const prevDisabled = !infinite && activeIndex === 0;
    const nextDisabled = !infinite && activeIndex === slides.length - 1;
    const prevButtonElement = prevButton || (
      <View
        as="button"
        fontFamily="inherit"
        type="button"
        aria-label="Previous slide"
        interactive={!prevDisabled && !reduced ? 'press' : undefined}
        {...NavigationButtonStyles}
        transition={transition('fast')}
        {...views?.prevButton}
      >
        &#10094;
      </View>
    );
    const nextButtonElement = nextButton || (
      <View
        as="button"
        fontFamily="inherit"
        type="button"
        aria-label="Next slide"
        interactive={!nextDisabled && !reduced ? 'press' : undefined}
        {...NavigationButtonStyles}
        transition={transition('fast')}
        {...views?.nextButton}
      >
        &#10095;
      </View>
    );
    return (
      <>
        <View
          position="absolute"
          top="50%"
          transform="translateY(-50%)"
          left={navigationPosition === 'inside' ? '10px' : '-40px'}
          onClick={prevSlide}
          cursor={prevDisabled ? 'not-allowed' : 'pointer'}
          opacity={prevDisabled ? 0.5 : 1}
        >
          {prevButtonElement}
        </View>
        <View
          position="absolute"
          top="50%"
          transform="translateY(-50%)"
          right={navigationPosition === 'inside' ? '10px' : '-40px'}
          onClick={nextSlide}
          cursor={nextDisabled ? 'not-allowed' : 'pointer'}
          opacity={nextDisabled ? 0.5 : 1}
        >
          {nextButtonElement}
        </View>
      </>
    );
  };
  const renderIndicators = () => {
    if (!showIndicators) return null;
    return (
      <Horizontal
        position="absolute"
        left="0"
        right="0"
        justifyContent="center"
        {...(indicatorPosition === 'top'
          ? { top: '10px' }
          : { bottom: '10px' })}
        {...views?.indicators}
      >
        {slides.map((_, index) => (
          <View
            key={index}
            onClick={() => goToSlide(index)}
            cursor="pointer"
            data-state={index === activeIndex ? 'active' : 'inactive'}
            {...IndicatorStyles[indicatorVariant]}
            transition={transition('fast')}
            {...(index === activeIndex
              ? { ...ActiveIndicatorStyles[indicatorVariant] }
              : {})}
            {...views?.indicator}
            {...(index === activeIndex ? views?.activeIndicator : {})}
          >
            {indicatorVariant === 'number' && index + 1}
          </View>
        ))}
      </Horizontal>
    );
  };
  const hasCompoundComponents = useMemo(() => {
    return React.Children.toArray(children).some(
      (child) =>
        React.isValidElement(child) &&
        (child.type === CarouselContentComponent ||
          child.type === CarouselItemComponent ||
          child.type === CarouselPreviousComponent ||
          child.type === CarouselNextComponent)
    );
  }, [children]);
  if (hasCompoundComponents) {
    return (
      <MotionScope disableMotion={disableMotion}>
        <CarouselContext.Provider
          value={{
            currentIndex: activeIndex,
            totalSlides,
            goToSlide,
            goToNext: nextSlide,
            goToPrevious: prevSlide,
            canGoNext: carouselState.canGoNext,
            canGoPrevious: carouselState.canGoPrevious,
            registerSlide: carouselState.registerSlide,
            unregisterSlide: carouselState.unregisterSlide,
            styles: {
              ...getDefaultCarouselStyles(),
              ...views,
            },
            contentId: carouselState.contentId,
            infinite,
          }}
        >
          <View
            ref={inViewRef as any}
            role="region"
            aria-roledescription="carousel"
            aria-label="Carousel"
            position="relative"
            width="100%"
            height="100%"
            overflow="hidden"
            {...views?.container}
            {...props}
          >
            {children}
          </View>
        </CarouselContext.Provider>
      </MotionScope>
    );
  }
  const isVertical = direction === 'vertical';
  const trackTransform = isVertical
    ? `translate3d(0, -${activeIndex * 100}%, 0)`
    : `translate3d(-${activeIndex * 100}%, 0, 0)`;

  return (
    <MotionScope disableMotion={disableMotion}>
      <View
        ref={inViewRef as any}
        role="region"
        aria-roledescription="carousel"
        aria-label="Carousel"
        position="relative"
        width="100%"
        height="100%"
        overflow="hidden"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleDragStart}
        onTouchMove={handleDragMove}
        onTouchEnd={handleDragEnd}
        onMouseDown={handleDragStart}
        onMouseMove={handleDragMove}
        onMouseUp={handleDragEnd}
        {...views?.container}
        {...props}
      >
        <View
          width="100%"
          height="100%"
          position="relative"
          display="flex"
          flexDirection={isVertical ? 'column' : 'row'}
          transition={
            reduced
              ? false
              : {
                  duration: transitionDuration,
                  ease: 'out',
                  properties: ['transform'],
                }
          }
          style={{ transform: trackTransform }}
          {...views?.slideWrapper}
        >
          {slides.map((slide, index) => (
            <CarouselSlide
              key={index}
              isActive={index === activeIndex}
              index={index}
              views={views?.slide}
            >
              {slide}
            </CarouselSlide>
          ))}
        </View>
        {renderNavigation()}
        {renderIndicators()}
      </View>
    </MotionScope>
  );
};
