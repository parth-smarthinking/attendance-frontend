import { useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { CircleCheck } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import { StackHeader } from '@/components/app/StackHeader';
import { Badge, Button, Card, Chip, ErrorText, FieldLabel, Input, Screen, Txt } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { useFormError } from '@/hooks/use-form-error';
import { createIssue } from '@/lib/api/endpoints';
import { errorMessage } from '@/lib/api/errors';
import { keys, useMyIssues } from '@/lib/api/queries';
import { fmtAgo } from '@/lib/format';
import type { IssueCategory, IssueStatus } from '@/types/api';

const CATEGORIES: { value: IssueCategory; label: string }[] = [
  { value: 'APP_PROBLEM', label: 'App problem' },
  { value: 'ATTENDANCE', label: 'Attendance' },
  { value: 'LOCATION', label: 'Location' },
  { value: 'DEVICE', label: 'Phone / device' },
  { value: 'OTHER', label: 'Other' },
];
const LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label])) as Record<IssueCategory, string>;
const STATUS: Record<IssueStatus, { label: string; tone: 'amber' | 'blue' | 'green' }> = {
  OPEN: { label: 'Sent', tone: 'amber' },
  IN_PROGRESS: { label: 'Being worked on', tone: 'blue' },
  RESOLVED: { label: 'Resolved', tone: 'green' },
};

/**
 * Report an issue: what it is about and what happened. The phone model, OS and app version go with it. The employee's
 * admin sees it under Reported Issues in the portal; the employee is told when it is worked on or resolved.
 */
export default function ReportIssueScreen() {
  const qc = useQueryClient();
  const mine = useMyIssues();
  const [category, setCategory] = useState<IssueCategory | null>(null);
  const [description, setDescription] = useState('');
  const [error, setError] = useFormError([category, description]);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit() {
    if (!category) return setError('Pick what the issue is about.');
    if (description.trim().length < 5) return setError('Describe what happened.');
    setError(null);
    setBusy(true);
    try {
      await createIssue({
        category,
        description: description.trim(),
        platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
        device_model: [Device.manufacturer, Device.modelName].filter(Boolean).join(' ').slice(0, 120) || undefined,
        os_version: Device.osVersion?.slice(0, 40) ?? undefined,
        app_version: Constants.expoConfig?.version,
      });
      void qc.invalidateQueries({ queryKey: keys.issues });
      setSent(true);
      setCategory(null);
      setDescription('');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen header={<StackHeader title="Report an issue" close modal />} bottomInset>
      {sent ? (
        <View style={styles.sent}>
          <CircleCheck size={22} color={colors.successInk} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={14} weight="semibold" color={colors.successInk}>
              Sent to your admin
            </Txt>
            <Txt size={12.5} color={colors.ink}>
              You will get a notification when they work on it.
            </Txt>
          </View>
        </View>
      ) : (
        <View style={styles.explain}>
          <Txt size={13} color={colors.ink}>
            Something not working? Tell your admin here. Your phone model and app version are sent with it.
          </Txt>
        </View>
      )}

      <FieldLabel>What is it about?</FieldLabel>
      <View style={styles.wrap}>
        {CATEGORIES.map((c) => (
          <Chip key={c.value} label={c.label} selected={category === c.value} onPress={() => { setCategory(c.value); setSent(false); }} />
        ))}
      </View>

      <FieldLabel hint={`${description.length}/2000`}>What happened?</FieldLabel>
      <Input
        value={description}
        onChangeText={(t) => { setDescription(t); setSent(false); }}
        placeholder="For example: check-out shows an error after the selfie"
        multiline
        maxLength={2000}
        style={{ minHeight: 120, textAlignVertical: 'top' }}
      />

      <ErrorText>{error}</ErrorText>
      <Button title="Send" size="lg" onPress={() => void submit()} loading={busy} style={{ marginTop: 20 }} />

      <Txt size={15} weight="semibold" style={{ marginTop: 28, marginBottom: 10 }}>
        Your reports
      </Txt>
      {mine.isPending ? (
        <ActivityIndicator color={colors.primary} />
      ) : !mine.data?.length ? (
        <Txt size={13} color={colors.muted}>
          You haven&apos;t reported anything yet.
        </Txt>
      ) : (
        mine.data.map((r) => (
          <Card key={r.id} style={{ padding: 14, marginBottom: 10, gap: 6 }}>
            <View style={styles.head}>
              <Txt size={13.5} weight="semibold" style={{ flex: 1 }}>
                {LABEL[r.category]}
              </Txt>
              <Badge label={STATUS[r.status].label} tone={STATUS[r.status].tone} dot />
            </View>
            <Txt size={13} color={colors.ink} numberOfLines={4}>
              {r.description}
            </Txt>
            {r.admin_remark && (
              <View style={styles.reply}>
                <Txt size={12} weight="semibold" color={colors.muted}>
                  {r.handled_by ? `Reply from ${r.handled_by.full_name}` : 'Reply from your admin'}
                </Txt>
                <Txt size={13} color={colors.ink}>
                  {r.admin_remark}
                </Txt>
              </View>
            )}
            <Txt size={11.5} color={colors.subtle}>
              Sent {fmtAgo(r.created_at)}
            </Txt>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  explain: { backgroundColor: colors.primarySoft, borderRadius: radius.lg, padding: 14 },
  sent: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.successSoft, borderRadius: radius.lg, padding: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reply: { backgroundColor: colors.porcelain, borderRadius: radius.md, padding: 10, gap: 2 },
});
