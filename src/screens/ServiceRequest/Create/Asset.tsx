import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Card, Container, HStack, Text, VStack, useAlert, Loader } from '@ui';
import styles from '../../ServiceProvider/SupportOfferings/styles';
import lcStyles from '../../SessionsSupport/styles';
import PageHeader from '@components/PageHeader';
import { useNavigation } from '@react-navigation/native';
import SchemaFormRenderer from '@components/SchemaFormRenderer';
import { ASSET_FORM_SCHEMA, REQUEST_ASSET_HIDE_FIELDS } from '@constants/ASSET_SCHEMA';
import type { FormSection, FormField } from '@components/SchemaFormRenderer/type';
import { useLanguage } from '@contexts/LanguageContext';
import { getSitesByProvince, getProvincesList } from '../../../services/usersService';
import { requestSession, getLivelihoodCategoriesOptions, getAssetTypesOptions } from '../../../services/mentoringService';
import { requestAssetPayloadMapping, toIdpTasksPayload, uploadService } from '@utils/supportProvider';
import { useProfileCompletion } from '@hooks';
import {
  SUPPORT_CATEGORIES,
  SUPPORT_OFFERING_TYPE_VALUES,
  SUPPORT_PROVIDER_ROUTES as ROUTES,
  ASSET_FORM_FIELDS as FORM_FIELDS,
  ASSET_SESSIONS_SUPPORT_TABS as SESSIONS_SUPPORT_TABS,
} from '@constants/SUPPORT_PROVIDER_CARDS';
import moment from 'moment';

/**
 * Clones the schema, running `patcher` over the named field so it can show a
 * live-computed value (e.g. a running total) without needing SchemaFormRenderer
 * itself to know about per-field computed content.
 */
const patchField = (schema: FormSection[], fieldName: string, patcher: (field: FormField) => FormField): FormSection[] =>
  schema.map((node) => ({
    ...node,
    rows: node.rows?.map((row) => ({
      ...row,
      fields: row.fields.map((f) => (f.name === fieldName ? patcher(f) : f)),
    })),
    children: node.children ? patchField(node.children, fieldName, patcher) : node.children,
  }));

// White card applies only to the form body, not the progress bar or step tabs
const FORM_CARD_PROPS = { bg: '$white', borderRadius: '$2xl', p: '$6' };

/**
 * Asset request flow (LC requesting an asset). The form values use the API field names
 * (provinces, sites, asset_types, ...); requestAssetPayloadMapping converts them to the
 * data types the Session model declares.
 */
const RequestAsset = (): React.JSX.Element => {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const { showAlert } = useAlert();

  const { allowedProvinces, allowedSites, isProfileLoading } = useProfileCompletion();

  const [provinces, setProvinces] = useState<any[]>([]);
  const [dynamicSites, setDynamicSites] = useState<any[]>([]);
  const [livelihoodCats, setLivelihoodCats] = useState<any[]>([]);
  const [assetTypeOpts, setAssetTypeOpts] = useState<any[]>([]);
  const [values, setValues] = useState<any>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFieldChange = useCallback((name: string, value: string) => {
    setValues((prev: any) => {
      const next = { ...prev, [name]: value };
      if (name === FORM_FIELDS.PROVINCE) next[FORM_FIELDS.SITE] = '';
      return next;
    });
  }, []);

  useEffect(() => {
    getProvincesList().then(setProvinces);
  }, []);

  useEffect(() => {
    if (!values[FORM_FIELDS.PROVINCE]) {
      setDynamicSites([]);
      return;
    }
    getSitesByProvince({ provinceId: values[FORM_FIELDS.PROVINCE], page: 1, limit: 100 })
      .then((res) => setDynamicSites(res.result?.data || []))
      .catch(() => setDynamicSites([]));
  }, [values[FORM_FIELDS.PROVINCE]]);

  useEffect(() => {
    getLivelihoodCategoriesOptions()
      .then((res) => setLivelihoodCats(res || []))
      .catch((err: any) => console.warn('Failed to fetch livelihood categories:', err));

    getAssetTypesOptions()
      .then((res) => setAssetTypeOpts(res || []))
      .catch((err: any) => console.warn('Failed to fetch asset types:', err));
  }, []);

  const optionsMap = useMemo(() => {
    const filteredProvinces =
      allowedProvinces && allowedProvinces.length > 0
        ? provinces.filter((p: any) => allowedProvinces.includes(p._id || p.id))
        : provinces;

    const filteredSites =
      allowedSites && allowedSites.length > 0
        ? dynamicSites.filter((s: any) => allowedSites.includes(s._id || s.id))
        : dynamicSites;

    return {
      provinces: filteredProvinces.map((p: any) => ({ value: p._id || p.id || p.name, label: p.name || p.label })),
      sites: filteredSites.map((s: any) => ({ value: s._id || s.id || s.name, label: s.name || s.label })),
      assetTypes: assetTypeOpts,
      livelihoodCategories: livelihoodCats,
    };
  }, [provinces, dynamicSites, livelihoodCats, assetTypeOpts, allowedProvinces, allowedSites]);

  const totalFundBreakdownText = useMemo(() => {
    const perParticipant = Number(values.estimated_value);
    const quantity = Number(values.seats_limit);
    if (!perParticipant || !quantity) return '';
    return t(
      'supportProvider.assetForm.step1.totalFundBreakdown',
      `R ${perParticipant.toLocaleString()} per participant × ${quantity} funded participants`,
    );
  }, [values.estimated_value, values.seats_limit, t]);

  const totalFundAvailableText = useMemo(() => {
    const perParticipant = Number(values.estimated_value);
    const quantity = Number(values.seats_limit);
    if (!perParticipant || !quantity) return '';
    return `R ${(perParticipant * quantity).toLocaleString()}`;
  }, [values.estimated_value, values.seats_limit]);

  const schema = useMemo(() => {
    const withFund = patchField(ASSET_FORM_SCHEMA(REQUEST_ASSET_HIDE_FIELDS), 'totalFundBreakdown', (field) => ({
      ...field,
      subTitle: { ...field.subTitle, fallback: totalFundBreakdownText },
      badge: field.badge
        ? { ...field.badge, value: { ...field.badge.value, fallback: totalFundAvailableText } }
        : field.badge,
    }));
    // The request page asks for the total asset value (not per participant) and an optional quantity
    const withValue = patchField(withFund, 'estimated_value', (field) =>
      field.label?.key === 'estimatedValue'
        ? { ...field, label: { key: 'estimatedValueRequest', fallback: 'Estimated Asset Value (Rands)' } }
        : field);
    return patchField(withValue, 'seats_limit', (field) =>
      field.type === 'text'
        ? {
          ...field,
          required: false,
          label: { key: 'quantityRequest', fallback: 'Quantity' },
          subTitle: {
            key: 'supportProvider.assetForm.step1.quantityRequestSubTitle',
            fallback: 'Total number of participants / units requiring funds for this asset',
          },
          validation: field.validation?.filter((rule) => rule.rule !== 'required'),
        }
        : field);
  }, [totalFundBreakdownText, totalFundAvailableText]);

  const handleSave = useCallback(async (formValues: any, isDraft: boolean) => {
    try {
      setIsSubmitting(true);
      setValues(formValues);

      // The shared request-session API enforces a 30 minute - 24 hour window on every request -
      // default to a valid 30 minute slot when availability is left blank.
      const startMoment = formValues.start_date ? moment(formValues.start_date) : moment();
      const endMoment = formValues.end_date ? moment(formValues.end_date) : moment(startMoment).add(2, 'years');

      const { isDraft: _ignored, ...fields } = formValues;
      const payload = await requestAssetPayloadMapping({
        ...fields,
        support_offering_type: SUPPORT_OFFERING_TYPE_VALUES.ASSET,
        agenda: formValues.description || formValues.title,
        //start_date: startMoment.unix(),
        //end_date: endMoment.unix(),
        requestees: formValues.requestees || [],
        recommended_for: ['user'],
        status: isDraft ? 'DRAFT' : 'Requested',
        time_zone: 'Asia/Kolkata',
        can_be_copied: false,
        certificate_provided: false,
        categories: formValues.livelihood_categories ? [formValues.livelihood_categories].flat() : [],
        idp_tasks: toIdpTasksPayload(null, SUPPORT_CATEGORIES.ASSET),
        delivery_mode: 'offline',
        meeting_info: { link: '', location: '' },
      });
      await requestSession(payload);

      showAlert(
        'success',
        isDraft
          ? t('supportProvider.createSupport.training.alerts.draftSaved')
          : t('supportProvider.assetForm.requestSuccessMessage'),
      );
      // @ts-ignore
      navigation.navigate(ROUTES.SESSIONS_SUPPORT, {
        activeTab: SESSIONS_SUPPORT_TABS.ACTIVE_TAB,
        activeSubTab: SESSIONS_SUPPORT_TABS.ACTIVE_SUB_TAB,
        refreshRequests: Date.now(),
      });
    } catch (err: any) {
      const errMsg = err?.data?.message || err?.message || t('common.somethingWentWrong');
      showAlert('error', errMsg);
    } finally {
      setIsSubmitting(false);
    }
  }, [navigation, showAlert, t]);

  const handleBackPress = () => {
    if (navigation.canGoBack && navigation.canGoBack()) {
      navigation.goBack();
    } else {
      // @ts-ignore
      navigation.navigate(ROUTES.SESSIONS_SUPPORT);
    }
  };

  if (isProfileLoading) {
    return <Loader fullScreen message="Loading..." />;
  }

  const headerBadge = (
    <HStack {...lcStyles.headerTitleHStack}>
      <Text {...lcStyles.headerSubTitleText}>{t('lc.requestAsset.title')}</Text>
      <Box {...lcStyles.headerBadgeBox}>
        <Text {...lcStyles.headerBadgeText}>{t('lc.requestAsset.badge')}</Text>
      </Box>
    </HStack>
  );

  return (
    <VStack flex={1}>
      <PageHeader
        rightSection={headerBadge}
        backButtonText={t('supportProvider.createSupport.changeType')}
        onBackPress={handleBackPress}
      />
      <Container {...styles.container}>
        <Card borderRadius="$2xl" bg="transparent" p="$0" shadowOpacity={0} elevation={0}>
          <SchemaFormRenderer
            schema={schema}
            optionsMap={optionsMap}
            values={values}
            t={t}
            onFieldChange={handleFieldChange}
            disableStepNavigation
            _formContainer={FORM_CARD_PROPS}
            onSubmit={(formValues) => handleSave(formValues, false)}
            onSaveDraft={(formValues) => handleSave(formValues, true)}
            isSubmitting={isSubmitting}
            uploadService={uploadService}
          />
        </Card>
      </Container>
    </VStack>
  );
};

export default RequestAsset;
