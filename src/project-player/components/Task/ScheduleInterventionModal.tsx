import React, { memo, useCallback } from 'react';
import { Box, Modal, Pressable, Text, VStack } from '@ui';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '@contexts/LanguageContext';
import { SUPPORT_OFFERING_TABS, SUPPORT_OFFERING_SUB_TABS } from '@constants/SUPPORT_PROVIDER_CARDS';

const OPTIONS = [
  { key: 'myself', title: 'projectPlayer.conductMyself', desc: 'projectPlayer.conductMyselfDesc' },
  { key: 'supportProvider', title: 'projectPlayer.conductSupportProvider', desc: 'projectPlayer.conductSupportProviderDesc' },
] as const;

interface ScheduleInterventionModalProps {
  isOpen: boolean;
  onClose: () => void;
  taskName?: string;
  /** Used to prefill the sessions filters: the task's session type, its pillar (session category) and the participant. */
  taskType?: string;
  taskPillar?: string;
  participantId?: string;
}

/**
 * "Who will be conducting <task>?" prompt. "Myself" opens the sessions-support page on My Sessions (with the task as context); the other option opens it normally.
 */
const ScheduleInterventionModal = memo<ScheduleInterventionModalProps>(({ isOpen, onClose, taskName, taskType, taskPillar, participantId }) => {
  const { t } = useLanguage();
  const navigation = useNavigation();

  const handleSelect = useCallback((optionKey: string) => {
    onClose();
    // "Myself": open the coach's own sessions with the task as context; otherwise the default Browse view.
    const params = optionKey === 'myself'
      ? {
          activeTab: SUPPORT_OFFERING_TABS.SESSIONS,
          activeSubTab: SUPPORT_OFFERING_SUB_TABS.MY_SESSIONS,
          fromTask: { name: taskName || '', type: taskType, pillar: taskPillar, participantId },
        }
      : undefined;
    // @ts-ignore
    navigation.navigate('sessions-support', params);
  }, [navigation, onClose, taskName, taskType, taskPillar, participantId]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      headerTitle={t('projectPlayer.scheduleIntervention')}
      headerAlignment="baseline"
      size="lg"
      cancelButtonText={t('projectPlayer.cancel')}
      confirmButtonText={t('projectPlayer.close')}
    >
      <VStack space="md">
        <Text>
          { t('projectPlayer.whoWillConductGeneric')}
        </Text>
        {OPTIONS.map((opt) => (
          <Pressable key={opt.key} onPress={() => handleSelect(opt.key)}>
            <Box borderWidth={1} borderColor="$borderLight200" borderRadius="$lg" padding="$4" $web-cursor="pointer">
              <Text fontWeight="$semibold">{t(opt.title)}</Text>
              <Text size="sm">{t(opt.desc)}</Text>
            </Box>
          </Pressable>
        ))}
      </VStack>
    </Modal>
  );
});
ScheduleInterventionModal.displayName = 'ScheduleInterventionModal';
export default ScheduleInterventionModal;
