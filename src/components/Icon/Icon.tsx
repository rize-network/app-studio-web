import { useTheme } from 'app-studio';
import React, { lazy, Suspense, useMemo } from 'react';
import {
  ArrowRight,
  ArrowUp,
  AtSign,
  BarChart,
  Battery,
  Bell,
  Bluetooth,
  Bookmark,
  Calendar,
  Camera,
  Check,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Clock,
  Cloud,
  Copy,
  CreditCard,
  Crop,
  Download,
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  Facebook,
  File,
  FileCode,
  FileText,
  Filter,
  Folder,
  Gift,
  GripHorizontal,
  GripVertical,
  Heart,
  Home,
  Image,
  ImagePlus,
  Info,
  Instagram,
  Layout,
  Link,
  Linkedin,
  Loader,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Mic,
  Minus,
  Moon,
  MoreHorizontal,
  MousePointer2,
  PanelLeft,
  Paperclip,
  Pause,
  Play,
  Plus,
  Power,
  Printer,
  Redo2,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  Send,
  Settings,
  Shapes,
  Share,
  Shield,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Square,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash,
  TriangleAlert,
  Twitch,
  Twitter,
  Type,
  Undo2,
  Unlock,
  Upload,
  User,
  Video,
  Volume,
  Wand,
  Wifi,
  X,
  Youtube,
  Zap,
  ZoomIn,
  ZoomOut,
  type LucideProps,
} from 'lucide-react';
import {
  IconWrapper,
  clearRegisteredIcons,
  getRegisteredIcon,
  getRegisteredIconLoader,
  normalizeIconName,
  registerIconLoader,
  registerIcons,
  resolveIconFromMap,
  warnAboutUnknownIcon,
  type IconComponent,
  type IconLoader,
  type IconMap,
  type IconName,
  type IconProps,
} from './Icon.frame';

export {
  clearRegisteredIcons,
  registerIconLoader,
  registerIcons,
  type IconComponent,
  type IconLoader,
  type IconMap,
  type IconName,
  type IconProps,
};

// Cache for optional runtime-loaded lazy icon components (only populated when a
// loader is installed with `registerIconLoader` or passed to an icon).
const loaderCaches = new WeakMap<
  IconLoader,
  Map<string, React.LazyExoticComponent<React.ComponentType<LucideProps>>>
>();

const getLazyIcon = (
  iconName: string,
  loader: IconLoader,
  fallback?: React.ReactNode,
  children?: React.ReactNode
) => {
  let iconCache = loaderCaches.get(loader);
  if (!iconCache) {
    iconCache = new Map();
    loaderCaches.set(loader, iconCache);
  }
  if (!iconCache.has(iconName)) {
    iconCache.set(
      iconName,
      lazy<React.ComponentType<LucideProps>>(async () => {
        const loaded = await loader(iconName);
        const component =
          loaded && typeof loaded === 'object' && 'default' in loaded
            ? loaded.default
            : loaded;
        if (!component) warnAboutUnknownIcon(iconName);
        return component
          ? { default: component }
          : { default: () => <>{fallback || children || null}</> };
      })
    );
  }
  return iconCache.get(iconName)!;
};

export const Icon: React.FC<IconProps> = React.memo(
  ({
    name,
    icon,
    icons,
    loader: loaderProp,
    widthHeight = 24,
    color = 'currentColor',
    filled = false,
    strokeWidth = 1,
    size,
    children,
    fallback,
    ...props
  }) => {
    const { getColor } = useTheme();

    // Use size if provided, otherwise fallback to widthHeight (numeric part if possible)
    const iconSize = size || widthHeight;

    // Memoize SVG props to avoid creating new objects on every render
    const svgProps = useMemo(() => {
      const themeColor =
        color === 'inherit' ? 'currentColor' : getColor(color as string);
      return {
        fill: filled ? themeColor : 'none',
        stroke: themeColor,
        strokeWidth: strokeWidth as number | string,
        strokeLinecap: 'round' as const,
        strokeLinejoin: 'round' as const,
      };
    }, [filled, color, strokeWidth, getColor]);

    if (icon) {
      if (React.isValidElement(icon)) {
        return (
          <IconWrapper widthHeight={iconSize} color={color} {...props}>
            {icon}
          </IconWrapper>
        );
      }
      const ExplicitIcon = icon as IconComponent;
      return (
        <IconWrapper widthHeight={iconSize} color={color} {...props}>
          <ExplicitIcon size={iconSize as number | string} {...svgProps} />
        </IconWrapper>
      );
    }

    if (!name) {
      return (
        <IconWrapper widthHeight={widthHeight} color={color} {...props}>
          {children ?? fallback ?? null}
        </IconWrapper>
      );
    }

    const resolvedIcon =
      resolveIconFromMap(icons, name) ?? getRegisteredIcon(name);
    if (resolvedIcon) {
      const RegisteredIcon = resolvedIcon;
      return (
        <IconWrapper widthHeight={iconSize} color={color} {...props}>
          <RegisteredIcon size={iconSize as number | string} {...svgProps} />
        </IconWrapper>
      );
    }

    const loader = loaderProp ?? getRegisteredIconLoader().loader;
    if (loader) {
      const iconName = normalizeIconName(name);
      const LazyIcon = getLazyIcon(iconName, loader, fallback, children);
      return (
        <IconWrapper widthHeight={iconSize} color={color} {...props}>
          <Suspense fallback={fallback || null}>
            <LazyIcon size={iconSize as number | string} {...svgProps} />
          </Suspense>
        </IconWrapper>
      );
    }

    if (!fallback && !children) warnAboutUnknownIcon(name);
    return (
      <IconWrapper widthHeight={iconSize} color={color} {...props}>
        {fallback ?? children ?? null}
      </IconWrapper>
    );
  }
);

// Named icon components bind their static Lucide glyph directly so bundlers
// tree-shake unused exports and never drag in dynamicIconImports.
const createStaticIcon = (
  Glyph: React.ComponentType<LucideProps>,
  defaultProps: Partial<Omit<IconProps, 'name' | 'icon' | 'icons'>> = {},
  displayName?: string
) => {
  const IconComponent: React.FC<Omit<IconProps, 'name'>> = (props) => (
    <Icon icon={Glyph} {...defaultProps} {...props} />
  );
  IconComponent.displayName =
    displayName || `${Glyph.displayName || Glyph.name || 'Lucide'}Icon`;
  return IconComponent;
};

export const UserIcon = /* @__PURE__ */ createStaticIcon(
  User,
  { filled: false },
  'userIcon'
);
export const HelpIcon = /* @__PURE__ */ createStaticIcon(
  CircleHelp,
  { filled: false },
  'circle-helpIcon'
);
export const FolderIcon = /* @__PURE__ */ createStaticIcon(
  Folder,
  { filled: false },
  'folderIcon'
);
export const ChevronIcon = /* @__PURE__ */ createStaticIcon(
  ChevronUp,
  { filled: false },
  'chevron-upIcon'
);
export const DragHandleIcon = /* @__PURE__ */ createStaticIcon(
  GripVertical,
  { filled: false },
  'grip-verticalIcon'
);
export const FileIcon = /* @__PURE__ */ createStaticIcon(
  File,
  { filled: false },
  'fileIcon'
);
export const VideoIcon = /* @__PURE__ */ createStaticIcon(
  Video,
  { filled: false },
  'videoIcon'
);
export const ImageIcon = /* @__PURE__ */ createStaticIcon(
  Image,
  { filled: false },
  'imageIcon'
);
export const AudioIcon = /* @__PURE__ */ createStaticIcon(
  Volume,
  { filled: false },
  'volumeIcon'
);
export const TwitterIcon = /* @__PURE__ */ createStaticIcon(
  Twitter,
  { filled: false },
  'twitterIcon'
);
export const XIcon = /* @__PURE__ */ createStaticIcon(
  X,
  { filled: false },
  'xIcon'
);
export const TwitchIcon = /* @__PURE__ */ createStaticIcon(
  Twitch,
  { filled: false },
  'twitchIcon'
);
export const CloseIcon = /* @__PURE__ */ createStaticIcon(
  X,
  { filled: false, strokeWidth: 2 },
  'xIcon'
);
export const InstagramIcon = /* @__PURE__ */ createStaticIcon(
  Instagram,
  { filled: false },
  'instagramIcon'
);
export const YoutubeIcon = /* @__PURE__ */ createStaticIcon(
  Youtube,
  { filled: false },
  'youtubeIcon'
);
export const FacebookIcon = /* @__PURE__ */ createStaticIcon(
  Facebook,
  { filled: false },
  'facebookIcon'
);
export const LinkedinIcon = /* @__PURE__ */ createStaticIcon(
  Linkedin,
  { filled: false },
  'linkedinIcon'
);
export const ThreadsIcon = /* @__PURE__ */ createStaticIcon(
  AtSign,
  { filled: false },
  'at-signIcon'
);
export const MinusIcon = /* @__PURE__ */ createStaticIcon(
  Minus,
  { filled: false },
  'minusIcon'
);
export const InfoIcon = /* @__PURE__ */ createStaticIcon(
  Info,
  { filled: false },
  'infoIcon'
);
export const PlayIcon = /* @__PURE__ */ createStaticIcon(
  Play,
  { filled: false },
  'playIcon'
);
export const PauseIcon = /* @__PURE__ */ createStaticIcon(
  Pause,
  { filled: false },
  'pauseIcon'
);
export const HeartIcon = /* @__PURE__ */ createStaticIcon(
  Heart,
  { filled: false },
  'heartIcon'
);
export const StarIcon = /* @__PURE__ */ createStaticIcon(
  Star,
  { filled: false },
  'starIcon'
);
export const SaveIcon = /* @__PURE__ */ createStaticIcon(
  Save,
  { filled: false },
  'saveIcon'
);
export const WarningIcon = /* @__PURE__ */ createStaticIcon(
  TriangleAlert,
  { filled: false },
  'triangle-alertIcon'
);
export const BatteryIcon = /* @__PURE__ */ createStaticIcon(
  Battery,
  { filled: false },
  'batteryIcon'
);
export const BookmarkIcon = /* @__PURE__ */ createStaticIcon(
  Bookmark,
  { filled: false },
  'bookmarkIcon'
);
export const CloudIcon = /* @__PURE__ */ createStaticIcon(
  Cloud,
  { filled: false },
  'cloudIcon'
);
export const CopyIcon = /* @__PURE__ */ createStaticIcon(
  Copy,
  { filled: false },
  'copyIcon'
);
export const DustBinIcon = /* @__PURE__ */ createStaticIcon(
  Trash,
  { filled: false },
  'trashIcon'
);
export const DeleteIcon = DustBinIcon;
export const EditIcon = /* @__PURE__ */ createStaticIcon(
  Edit,
  { filled: false },
  'editIcon'
);
export const MicrophoneIcon = /* @__PURE__ */ createStaticIcon(
  Mic,
  { filled: false },
  'micIcon'
);
export const StopIcon = /* @__PURE__ */ createStaticIcon(
  Square,
  { filled: false },
  'squareIcon'
);
export const SendIcon = /* @__PURE__ */ createStaticIcon(
  Send,
  { filled: false },
  'sendIcon'
);
export const LoadingSpinnerIcon = /* @__PURE__ */ createStaticIcon(
  Loader,
  { filled: false },
  'loaderIcon'
);
export const AttachmentIcon = /* @__PURE__ */ createStaticIcon(
  Paperclip,
  { filled: false },
  'paperclipIcon'
);
export const SearchIcon = /* @__PURE__ */ createStaticIcon(
  Search,
  { filled: false },
  'searchIcon'
);
export const HomeIcon = /* @__PURE__ */ createStaticIcon(
  Home,
  { filled: false },
  'homeIcon'
);
export const SettingsIcon = /* @__PURE__ */ createStaticIcon(
  Settings,
  { filled: false },
  'settingsIcon'
);
export const DownloadIcon = /* @__PURE__ */ createStaticIcon(
  Download,
  { filled: false },
  'downloadIcon'
);
export const ShareIcon = /* @__PURE__ */ createStaticIcon(
  Share,
  { filled: false },
  'shareIcon'
);
export const TickIcon = /* @__PURE__ */ createStaticIcon(
  Check,
  { filled: false },
  'checkIcon'
);
export const PlusIcon = /* @__PURE__ */ createStaticIcon(
  Plus,
  { filled: false },
  'plusIcon'
);
export const CloseEyeIcon = /* @__PURE__ */ createStaticIcon(
  EyeOff,
  { filled: false },
  'eye-offIcon'
);
export const OpenEyeIcon = /* @__PURE__ */ createStaticIcon(
  Eye,
  { filled: false },
  'eyeIcon'
);
export const LockIcon = /* @__PURE__ */ createStaticIcon(
  Lock,
  { filled: false },
  'lockIcon'
);
export const ProfileIcon = /* @__PURE__ */ createStaticIcon(
  User,
  { filled: false },
  'userIcon'
);
export const ExternalLinkIcon = /* @__PURE__ */ createStaticIcon(
  ExternalLink,
  { filled: false },
  'external-linkIcon'
);
export const SuccessIcon = /* @__PURE__ */ createStaticIcon(
  CircleCheck,
  { filled: false },
  'check-circleIcon'
);
export const ErrorIcon = /* @__PURE__ */ createStaticIcon(
  CircleAlert,
  { filled: false },
  'alert-circleIcon'
);
export const NotificationIcon = /* @__PURE__ */ createStaticIcon(
  Bell,
  { filled: false },
  'bellIcon'
);
export const DocumentIcon = /* @__PURE__ */ createStaticIcon(
  FileText,
  { filled: false },
  'file-textIcon'
);
export const ChartIcon = /* @__PURE__ */ createStaticIcon(
  BarChart,
  { filled: false },
  'bar-chartIcon'
);
export const MoonIcon = /* @__PURE__ */ createStaticIcon(
  Moon,
  { filled: false },
  'moonIcon'
);
export const PanelIcon = /* @__PURE__ */ createStaticIcon(
  PanelLeft,
  { filled: false },
  'panel-leftIcon'
);
export const UploadIcon = /* @__PURE__ */ createStaticIcon(
  Upload,
  { filled: false },
  'uploadIcon'
);

export const CheckIcon = TickIcon;
export const BackIcon = (props: IconProps) => (
  <ChevronIcon orientation="left" {...props} />
);
export const ZoomOutIcon = /* @__PURE__ */ createStaticIcon(
  ZoomOut,
  { filled: false },
  'zoom-outIcon'
);
export const TextIcon = /* @__PURE__ */ createStaticIcon(
  Type,
  { filled: false },
  'typeIcon'
);
export const ShapeIcon = /* @__PURE__ */ createStaticIcon(
  Shapes,
  { filled: false },
  'shapesIcon'
);
export const RotateIcon = /* @__PURE__ */ createStaticIcon(
  RotateCw,
  { filled: false },
  'rotate-cwIcon'
);
export const GiftIcon = /* @__PURE__ */ createStaticIcon(
  Gift,
  { filled: false },
  'giftIcon'
);
export const ShieldIcon = /* @__PURE__ */ createStaticIcon(
  Shield,
  { filled: false },
  'shieldIcon'
);
export const LogoutIcon = /* @__PURE__ */ createStaticIcon(
  LogOut,
  { filled: false },
  'log-outIcon'
);
export const PowerOffIcon = /* @__PURE__ */ createStaticIcon(
  Power,
  { filled: false },
  'powerIcon'
);
export const LinkIcon = /* @__PURE__ */ createStaticIcon(
  Link,
  { filled: false },
  'linkIcon'
);
export const LayoutIcon = /* @__PURE__ */ createStaticIcon(
  Layout,
  { filled: false },
  'layoutIcon'
);
export const ZapIcon = /* @__PURE__ */ createStaticIcon(
  Zap,
  { filled: false },
  'zapIcon'
);
export const CreditCardIcon = /* @__PURE__ */ createStaticIcon(
  CreditCard,
  { filled: false },
  'credit-cardIcon'
);
export const MoreIcon = /* @__PURE__ */ createStaticIcon(
  MoreHorizontal,
  { filled: false },
  'more-horizontalIcon'
);
export const TrashIcon = DustBinIcon;
export const FilterIcon = /* @__PURE__ */ createStaticIcon(
  Filter,
  { filled: false },
  'filterIcon'
);
export const CalendarIcon = /* @__PURE__ */ createStaticIcon(
  Calendar,
  { filled: false },
  'calendarIcon'
);
export const ClockIcon = /* @__PURE__ */ createStaticIcon(
  Clock,
  { filled: false },
  'clockIcon'
);
export const MapPinIcon = /* @__PURE__ */ createStaticIcon(
  MapPin,
  { filled: false },
  'map-pinIcon'
);
export const MenuIcon = /* @__PURE__ */ createStaticIcon(
  Menu,
  { filled: false },
  'menuIcon'
);
export const RefreshIcon = /* @__PURE__ */ createStaticIcon(
  RefreshCw,
  { filled: false },
  'refresh-cwIcon'
);
export const PrintIcon = /* @__PURE__ */ createStaticIcon(
  Printer,
  { filled: false },
  'printerIcon'
);
export const MagicWandIcon = /* @__PURE__ */ createStaticIcon(
  Wand,
  { filled: false },
  'wandIcon'
);
export const UnLikeIcon = /* @__PURE__ */ createStaticIcon(
  ThumbsDown,
  { filled: false },
  'thumbs-downIcon'
);
export const LikeIcon = /* @__PURE__ */ createStaticIcon(
  ThumbsUp,
  { filled: false },
  'thumbs-upIcon'
);
export const CameraIcon = /* @__PURE__ */ createStaticIcon(
  Camera,
  { filled: false },
  'cameraIcon'
);
export const BluetoothIcon = /* @__PURE__ */ createStaticIcon(
  Bluetooth,
  { filled: false },
  'bluetoothIcon'
);
export const UnlockIcon = /* @__PURE__ */ createStaticIcon(
  Unlock,
  { filled: false },
  'unlockIcon'
);
export const WifiIcon = /* @__PURE__ */ createStaticIcon(
  Wifi,
  { filled: false },
  'wifiIcon'
);
export const BoldArrowIcon = /* @__PURE__ */ createStaticIcon(
  ArrowRight,
  { filled: false },
  'arrow-rightIcon'
);
export const ArrowIcon = /* @__PURE__ */ createStaticIcon(
  ArrowUp,
  { filled: false },
  'arrow-upIcon'
);
export const SpinnerIcon = /* @__PURE__ */ createStaticIcon(
  Loader,
  { filled: false },
  'loaderIcon'
);
export const SliderIcon = /* @__PURE__ */ createStaticIcon(
  SlidersHorizontal,
  { filled: false },
  'sliders-horizontalIcon'
);
export const CropIcon = /* @__PURE__ */ createStaticIcon(
  Crop,
  { filled: false },
  'cropIcon'
);
export const ZoomInIcon = /* @__PURE__ */ createStaticIcon(
  ZoomIn,
  { filled: false },
  'zoom-inIcon'
);
export const DragHandleLinesIcon = /* @__PURE__ */ createStaticIcon(
  GripHorizontal,
  { filled: false },
  'grip-horizontalIcon'
);
export const MousePointerIcon = /* @__PURE__ */ createStaticIcon(
  MousePointer2,
  { filled: false },
  'mouse-pointer-2Icon'
);
export const UndoIcon = /* @__PURE__ */ createStaticIcon(
  Undo2,
  { filled: false },
  'undo-2Icon'
);
export const RedoIcon = /* @__PURE__ */ createStaticIcon(
  Redo2,
  { filled: false },
  'redo-2Icon'
);
export const ImagePlusIcon = /* @__PURE__ */ createStaticIcon(
  ImagePlus,
  { filled: false },
  'image-plusIcon'
);
export const FileCodeIcon = /* @__PURE__ */ createStaticIcon(
  FileCode,
  { filled: false },
  'file-codeIcon'
);
export const SparklesIcon = /* @__PURE__ */ createStaticIcon(
  Sparkles,
  { filled: false },
  'sparklesIcon'
);
export const SmileIcon = /* @__PURE__ */ createStaticIcon(
  Smile,
  { filled: false },
  'smileIcon'
);
