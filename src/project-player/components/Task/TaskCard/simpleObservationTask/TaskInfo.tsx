import React, { memo } from 'react';
import {
  Box, Button, ButtonIcon, ButtonText, HStack, Pressable,
  Text, Tooltip, TooltipContent, TooltipText, VStack,
} from '@ui';
import { LucideIcon } from '@ui/index';
import { TYPOGRAPHY } from '@constants/TYPOGRAPHY';
import { ROLE_NAMES } from '@constants/ROLES';
import { useAuth } from '@contexts/AuthContext';
import { taskCardStyles } from '../styles';
import { taskAccordionStyles } from '../../TaskAccordion/styles';
import type { Task } from '../../../../types/project.types';

interface ContentWrapperProps {
  isInterventionPlanEditMode: boolean;
  isObservationTask: boolean;
  onPress: () => void;
  children: React.ReactNode;
}
const ContentWrapper = memo<ContentWrapperProps>(({ isInterventionPlanEditMode, isObservationTask, onPress, children }) => {
  if (isInterventionPlanEditMode && isObservationTask) return <Pressable onPress={onPress}>{children}</Pressable>;
  return <>{children}</>;
});
ContentWrapper.displayName = 'ContentWrapper';

export type IdpTagKind = keyof Omit<typeof taskCardStyles.idpStatusTag, 'base'>;

const TAG_ICONS: Partial<Record<IdpTagKind, string>> = {
  scheduled: 'Calendar',
  notScheduled: 'Clock',
};

/** Single pill used for every IDP task status tag (To-do, Done, Attended, Scheduled, Not Scheduled, Missed, Cancelled). */
const IdpStatusTag = memo<{ kind: IdpTagKind; label: string; opacity?: number }>(({ kind, label, opacity }) => {
  const tag = taskCardStyles.idpStatusTag[kind] as { bg: string; color: string; borderColor: string; strikeThrough?: boolean };
  const icon = TAG_ICONS[kind];
  return (
    <Box {...taskCardStyles.idpStatusTag.base} bg={tag.bg} borderColor={tag.borderColor}>
      <HStack space="xs" alignItems="center">
        {icon && <LucideIcon name={icon as any} size={12} color={tag.color} />}
        <Text fontSize="$xs" fontWeight="$medium" color={tag.color} opacity={opacity}
          textDecorationLine={tag.strikeThrough ? 'line-through' : 'none'}>{label}</Text>
      </HStack>
    </Box>
  );
});
IdpStatusTag.displayName = 'IdpStatusTag';

interface StatusBadgeTriggerProps {
  triggerProps: any; isCompleted: boolean; isManualToggleDisabled: boolean;
  isStatusUpdating: boolean; doneText: string; toDoText: string;
}
const StatusBadgeTrigger = memo<StatusBadgeTriggerProps>(
  ({ triggerProps, isCompleted, isManualToggleDisabled, isStatusUpdating, doneText, toDoText }) => {
    return (
      <Pressable {...triggerProps} disabled>
        <IdpStatusTag kind={isCompleted ? 'done' : 'todo'} label={isCompleted ? doneText : toDoText}
          opacity={isStatusUpdating ? 0.5 : 1} />
      </Pressable>
    );
  },
);
StatusBadgeTrigger.displayName = 'StatusBadgeTrigger';

export interface TaskInfoProps {
  task: Task;
  isPreview: boolean; isReadOnly: boolean; isWeb: boolean; isCompleted: boolean;
  showCheckbox: boolean; showAsCard: boolean; isInterventionPlanEditMode: boolean;
  isObservationTask: boolean; isEvidenceRequired: boolean; isManualToggleDisabled: boolean;
  isStatusUpdating: boolean;
  handleTaskClick: () => void; handleTitlePress: (canChangePathway?: any) => void; handleOpenPreviewModal: () => void;
  doneText: string; toDoText: string; evidenceRequiredText: string;
  completeFormText: string; uploadEvidenceText: string; fileText: string; filesText: string;
  sessionBadgeText?: string;
  coachBadgeText?: string;
  notScheduledText?: string;
  sessionStatus?: 'attended' | 'scheduled' | 'missed' | 'cancelled' | null;
}

const TaskInfo = memo<TaskInfoProps>(({
  task, isPreview, isReadOnly, isWeb, isCompleted, showCheckbox, showAsCard,
  isInterventionPlanEditMode, isObservationTask, isEvidenceRequired,
  isManualToggleDisabled, isStatusUpdating,
  handleTaskClick, handleTitlePress, handleOpenPreviewModal,
  doneText, toDoText, evidenceRequiredText, completeFormText, uploadEvidenceText,
  fileText, filesText, sessionBadgeText, sessionStatus, coachBadgeText, notScheduledText,
}) => {
  const { user } = useAuth();
  // Participant Journey (participant viewing their own IDP): no file UI on tasks.
  const isParticipantView = user?.role === ROLE_NAMES.PARTICIPANT;
  const textStyle = showCheckbox ? { textDecorationLine: 'none' as const, opacity: isCompleted ? 0.6 : 1 } : {};
  const titleTypography = showAsCard ? TYPOGRAPHY.h4 : TYPOGRAPHY.h3;

  const taskBadge = isPreview && task?.isDeletable ? (
    <Box bg="$optionalBadgeBg" paddingHorizontal="$3" paddingVertical="$1" borderRadius="$full" alignSelf="center">
      <Text fontSize="$xs" fontWeight="$medium" color="$optionalBadgeText">Optional</Text>
    </Box>
  ) : null;

  // Shown in both intervention-plan edit mode and read-only mode so status
  // information is always visible to the viewer.
  const evidenceRequiredBadge = isEvidenceRequired && showAsCard && isInterventionPlanEditMode ? (
    <Box {...taskAccordionStyles.actionRequiredBadge}>
      <Text {...taskAccordionStyles.actionRequiredText}>{evidenceRequiredText || 'Evidence Required'}</Text>
    </Box>
  ) : null;

  const sessionBadge = sessionBadgeText && sessionStatus ? (
    <IdpStatusTag kind={sessionStatus} label={sessionBadgeText} />
  ) : null;

  const notScheduledBadge = notScheduledText ? (
    <IdpStatusTag kind="notScheduled" label={notScheduledText} />
  ) : null;

  const coachBadge = coachBadgeText ? <IdpStatusTag kind="coach" label={coachBadgeText} /> : null;

  const statusBadgeTriggerFn = (triggerProps: any) => (
    <StatusBadgeTrigger triggerProps={triggerProps} isCompleted={isCompleted}
      isManualToggleDisabled={isManualToggleDisabled} isStatusUpdating={isStatusUpdating}
      doneText={doneText} toDoText={toDoText} />
  );

  // Visible in intervention-plan edit mode AND read-only mode (tooltip disabled when
  // read-only because "complete form to mark done" hints are irrelevant to viewers).
  const statusBadge = (isInterventionPlanEditMode || isReadOnly) && showAsCard ? (
    <Tooltip
      isDisabled={isReadOnly || !isManualToggleDisabled || isStatusUpdating || isCompleted}
      placement="top"
      trigger={statusBadgeTriggerFn}
    >
      <TooltipContent {...taskCardStyles.tooltipContent}>
        <TooltipText {...taskCardStyles.tooltipText}>
          {isObservationTask ? completeFormText : uploadEvidenceText}
        </TooltipText>
      </TooltipContent>
    </Tooltip>
  ) : null;

  return (
    <VStack space="xs" flex={1}>
      {isPreview ? (
        <HStack space="sm" alignItems="center" flexWrap="wrap">
          <Text {...titleTypography} color="$textPrimary" {...textStyle} style={isWeb ? (taskCardStyles.webTextWrap as any) : undefined}>{task?.name}</Text>
          {taskBadge}{evidenceRequiredBadge}{sessionBadge}{notScheduledBadge}{coachBadge}
        </HStack>
      ) : isReadOnly ? (
        <>
          <ContentWrapper isInterventionPlanEditMode={isInterventionPlanEditMode} isObservationTask={isObservationTask} onPress={handleTaskClick}>
            <Text {...titleTypography} color="$textPrimary" {...textStyle} fontWeight={(titleTypography as any).fontWeight} style={isWeb ? (taskCardStyles.webTextWrap as any) : undefined}>{task.name}</Text>
          </ContentWrapper>
          <HStack space="sm" alignItems="center" flexWrap="wrap">
            {statusBadge}{sessionBadge}{notScheduledBadge}{coachBadge}{taskBadge}{evidenceRequiredBadge}
            {isReadOnly && isEvidenceRequired && (
              <Box {...taskAccordionStyles.actionRequiredBadge}>
                <Text {...taskAccordionStyles.actionRequiredText}>{evidenceRequiredText}</Text>
              </Box>
            )}
            {isReadOnly && !isParticipantView && task.attachments && task.attachments.length > 0 && (
              <Button variant={'outlineghost' as any} px="$2" height="$6" onPress={handleOpenPreviewModal}>
                <ButtonIcon as={LucideIcon} name="Paperclip" size={taskCardStyles.fileCountIcon.size} />
                <ButtonText {...taskCardStyles.fileCountText}>
                  {task.attachments.length}{' '}{task.attachments.length === 1 ? fileText : filesText}
                </ButtonText>
              </Button>
            )}
          </HStack>
        </>
      ) : (
        <>
          <ContentWrapper isInterventionPlanEditMode={isInterventionPlanEditMode} isObservationTask={isObservationTask} onPress={handleTaskClick}>
            <Pressable onPress={handleTitlePress}>
              <Text {...titleTypography} color="$textPrimary" {...textStyle} fontWeight={(titleTypography as any).fontWeight} style={isWeb ? (taskCardStyles.webTextWrap as any) : undefined}>{task.name}</Text>
            </Pressable>
          </ContentWrapper>
          <HStack space="sm" alignItems="center" flexWrap="wrap">
            {statusBadge}{sessionBadge}{notScheduledBadge}{coachBadge}{taskBadge}{evidenceRequiredBadge}
            {isInterventionPlanEditMode && task.attachments && task.attachments.length > 0 && (
              <Button variant={"outlineghost" as any} px="$2" height="$6" onPress={handleOpenPreviewModal}>
                <ButtonIcon as={LucideIcon} name="Paperclip" size={taskCardStyles.fileCountIcon.size} />
                <ButtonText {...taskCardStyles.fileCountText}>
                  {task.attachments?.length}{' '}{task.attachments?.length === 1 ? fileText : filesText}
                </ButtonText>
              </Button>
            )}
          </HStack>
        </>
      )}
    </VStack>
  );
});

TaskInfo.displayName = 'TaskInfo';
export default TaskInfo;
