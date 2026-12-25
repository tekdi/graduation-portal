export const myGraduationStyles = {
  page: {
    flex: 1 as const,
    bg: '$white' as const,
  },
  topHeaderBar: {
    width: '$full' as const,
    bg: '$white' as const,
    borderBottomWidth: 1 as const,
    borderBottomColor: '$inputBorder' as const,
  },
  headerContainer: {
    width: '$full' as const,
    px: '$6' as const,
    py: '$4' as const,
    '$md-px': '$8' as const,
  },
  headerTitleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    space: 'sm' as const,
  },
  backPressable: {
    borderRadius: '$md' as const,
  },
  backIconBox: {
    p: '$2' as const,
    bg: 'transparent' as const,
    borderRadius: '$md' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  backIconBoxHover: {
    bg: '$primary100' as const,
  },
  title: {
    color: '$textDark900' as const,
    fontSize: '$xl' as const,
    fontWeight: '$bold' as const,
  },
  contentArea: {
    flex: 1 as const,
    width: '$full' as const,
    bg: '$accent100' as const,
  },
  container: {
    width: '$full' as const,
    px: '$6' as const,
    py: '$6' as const,
    '$md-px': '$8' as const,
    '$md-py': '$8' as const,
  },
  content: {
    space: 'md' as const,
    alignItems: 'stretch' as const,
    width: '$full' as const,
  },
  messageCard: {
    p: '$8' as const,
    bg: '$white' as const,
    borderWidth: 1 as const,
    borderColor: '$borderColor' as const,
    borderRadius: '$xl' as const,
    alignItems: 'center' as const,
  },
  messageText: {
    fontSize: '$sm' as const,
    color: '$textMutedForeground' as const,
  },
  errorCard: {
    p: '$3' as const,
    bg: '$error50' as const,
    borderRadius: '$md' as const,
  },
  errorText: {
    fontSize: '$sm' as const,
    color: '$error700' as const,
  },
  journeyToggle: {
    alignSelf: 'flex-end' as const,
  },
  journeyToggleRow: {
    space: 'xs' as const,
    alignItems: 'center' as const,
  },
  journeyToggleText: {
    fontSize: '$xs' as const,
    color: '$primary600' as const,
  },
};
