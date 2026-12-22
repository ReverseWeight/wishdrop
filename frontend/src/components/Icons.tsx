// Small stroke icons drawn inline, so they take the text colour.
type Props = { className?: string };

function Icon({ className = 'size-5', children }: Props & { children: React.ReactNode }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const LogoIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M12 4v12" /><path d="M6 11l6 6 6-6" /><path d="M5 20h14" />
  </Icon>
);
export const HomeIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
  </Icon>
);
export const HeartIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
  </Icon>
);
export const TagIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M20 12l-8 8-9-9V3h8z" /><circle cx="7.5" cy="7.5" r="1.5" />
  </Icon>
);
export const BellIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" />
  </Icon>
);
export const LogoutIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M15 4h4v16h-4" /><path d="M10 8l-4 4 4 4" /><path d="M6 12h10" />
  </Icon>
);
export const PlusIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M12 5v14" /><path d="M5 12h14" />
  </Icon>
);
export const ArrowIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M7 17L17 7" /><path d="M8 7h9v9" />
  </Icon>
);
export const TrashIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" />
  </Icon>
);
export const EditIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
  </Icon>
);
