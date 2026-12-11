import React, { memo, useState } from 'react';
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

interface StatusBadgeTriggerProps {
  triggerProps: any; isCompleted: boolean; isManualToggleDisabled: boolean;
  isStatusUpdating: boolean; doneText: string; toDoText: string;
}
const StatusBadgeTrigger = memo<StatusBadgeTriggerProps>(
  ({ triggerProps, isCompleted, isManualToggleDisabled, isStatusUpdating, doneText, toDoText }) => {
    const [isHovered, setIsHovered] = useState(false);
    return (
      <Pressable {...triggerProps} disabled onHoverIn={() => setIsHovered(true)} onHoverOut={() => setIsHovered(false)}>
        <Box
          {...taskCardStyles.statusBadge}
          {...(isCompleted ? (isHovered ? taskCardStyles.statusBadgeDoneHover : taskCardStyles.statusBadgeDone) : taskCardStyles.statusBadgeToDo)}
          opacity={isManualToggleDisabled ? 1 : undefined} minWidth={50} justifyContent="center"
        >
          <Text
            {...(isCompleted ? (isHovered ? taskCardStyles.statusBadgeDoneTextHover : taskCardStyles.statusBadgeDoneText) : taskCardStyles.statusBadgeToDoText)}
            opacity={isStatusUpdating ? 0.5 : 1}
          >
            {isCompleted ? doneText : toDoText}
          </Text>
        </Box>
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
  sessionStatus?: 'attended' | 'scheduled' | 'missed' | null;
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

  const sessionColors = sessionStatus ? taskCardStyles.sessionBadge[sessionStatus] : undefined;
  const sessionBadge = sessionBadgeText && sessionColors ? (
    <Box {...taskCardStyles.statusBadge} {...taskCardStyles.statusBadgeDone}
      borderColor={sessionColors.borderColor} minWidth={50} justifyContent="center">
      <HStack space="xs" alignItems="center">
        {sessionStatus === 'scheduled' && <LucideIcon name="Calendar" size={12} color="$blue700" />}
        <Text {...taskCardStyles.statusBadgeDoneText} color={sessionColors.textColor}>{sessionBadgeText}</Text>
      </HStack>
    </Box>
  ) : null;

  const notScheduledBadge = notScheduledText ? (
    <Box {...taskCardStyles.statusBadge} bg={taskCardStyles.notScheduledBadge.bg}
      borderColor={taskCardStyles.notScheduledBadge.borderColor}
      borderRadius={taskCardStyles.notScheduledBadge.borderRadius} justifyContent="center">
      <HStack space="xs" alignItems="center">
        <LucideIcon name="Clock" size={12} color={taskCardStyles.notScheduledBadge.iconColor} />
        <Text {...taskCardStyles.notScheduledText}>{notScheduledText}</Text>
      </HStack>
    </Box>
  ) : null;

  const coachBadge = coachBadgeText ? (
    <Box {...taskCardStyles.statusBadge} {...taskCardStyles.statusBadgeDone}
      borderColor={taskCardStyles.sessionBadge.scheduled.borderColor} justifyContent="center">
      <Text {...taskCardStyles.statusBadgeDoneText} color={taskCardStyles.sessionBadge.scheduled.textColor}>{coachBadgeText}</Text>
    </Box>
  ) : null;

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
