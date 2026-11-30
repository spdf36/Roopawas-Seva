import { DAY, L, OCCUPATIONS, WARDS, defaultPin } from '@shared/data';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ApiError } from '../../api';
import { useAccounts, useCreateCitizen, useRemoveAccount, useRequests, useResetPin, useSetAccountActive } from '../../api/hooks';
import { CitizenFields, CitizenForm, EMPTY_CITIZEN, useValidateCitizen } from '../../components/CitizenFields';
import { Badge, Btn, Card, ConfirmBtn, ErrorText, Loaded, OkText, Row, Screen, Txt, useErrorText } from '../../components/ui';
import { useT } from '../../store';
import { C } from '../../theme';

/** Citizens who registered in the last 7 days get a "New" badge. */
const isNew = (createdAt: number) => Date.now() - createdAt < 7 * DAY;

export default function AdminUsers() {
  const { t, tl } = useT();
  const router = useRouter();
  const accounts = useAccounts('citizen');
  const requests = useRequests();
  const setActive = useSetAccountActive();
  const resetPin = useResetPin();
  const remove = useRemoveAccount();
  const errorText = useErrorText();
  const [notice, setNotice] = useState('');
  const actionError = setActive.error ?? resetPin.error ?? remove.error;
  const label = (list: { id: string; name: L }[], id?: string) => {
    const hit = list.find((o) => o.id === id);
    return hit ? tl(hit.name) : '—';
  };
  const citizens = accounts.data ? [...accounts.data].sort((a, b) => b.createdAt - a.createdAt) : undefined;
  const [adding, setAdding] = useState(false);

  return (
    <Screen back icon="account-multiple-outline" title={t('उपयोगकर्ता प्रबंधन', 'User Management')} subtitle={citizens ? t(`${citizens.length} पंजीकृत नागरिक`, `${citizens.length} registered citizens`) : undefined}>
      {adding ? (
        <NewCitizen onClose={() => setAdding(false)} />
      ) : (
        <Btn icon="account-plus" color={C.green} label={t('नया नागरिक जोड़ें', 'Add citizen')} onPress={() => setAdding(true)} />
      )}
      <ErrorText text={actionError ? errorText(actionError) : undefined} />
      <OkText text={notice} />
      <Loaded q={accounts}>
        {() => citizens?.map((u) => {
          const count = requests.data?.filter((r) => r.citizen.mobile === u.mobile).length;
          return (
            <Card key={u.id} style={{ gap: 10, opacity: u.active ? 1 : 0.6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Row gap={6} wrap>
                    <Txt w="b" size={16}>{u.name}</Txt>
                    {isNew(u.createdAt) ? <Badge label={t('नया', 'New')} color={C.green} soft={C.greenSoft} /> : null}
                    {u.active ? null : <Badge label={t('निष्क्रिय', 'Inactive')} color={C.red} soft={C.redSoft} />}
                  </Row>
                  <Txt size={13} color={C.sub}>+91 {u.mobile}</Txt>
                  <Txt size={12} color={C.sub}>{label(OCCUPATIONS, u.occupation)}  •  {label(WARDS, u.ward)}</Txt>
                </View>
                <View style={{ alignItems: 'center', gap: 6 }}>
                  {/* Opens this citizen's requests. */}
                  <Pressable onPress={() => router.push(`/admin/requests?q=${u.mobile}`)} accessibilityRole="link" style={{ alignItems: 'center' }}>
                    <Txt w="xb" size={20} color={C.blue}>{count ?? '…'}</Txt>
                    <Txt size={11} color={C.blue}>{t('आवेदन', 'requests')}</Txt>
                  </Pressable>
                </View>
              </View>
              <Row wrap gap={8}>
                <Btn
                  small outline color={u.active ? C.amber : C.green} disabled={setActive.isPending}
                  label={u.active ? t('निष्क्रिय करें', 'Deactivate') : t('सक्रिय करें', 'Activate')}
                  onPress={() => setActive.mutate({ id: u.id, active: !u.active })}
                />
                <ConfirmBtn
                  icon="lock-reset" color={C.navy} label={t('पिन रीसेट', 'Reset PIN')} busy={resetPin.isPending}
                  question={t(`पिन ${defaultPin(u.mobile)} (मोबाइल के आखिरी 4 अंक) कर दें?`, `Reset the PIN to ${defaultPin(u.mobile)} (last 4 digits of the mobile)?`)}
                  confirmLabel={t('हाँ, रीसेट करें', 'Yes, reset')}
                  onConfirm={() => { setNotice(''); resetPin.mutate(u.id, { onSuccess: () => setNotice(t(`${u.name} का पिन अब ${defaultPin(u.mobile)} है।`, `The PIN of ${u.name} is now ${defaultPin(u.mobile)}.`)) }); }}
                />
                <ConfirmBtn
                  label={t('हटाएँ', 'Delete')} busy={remove.isPending}
                  question={t('खाता और इनकी सभी शिकायतें, आवेदन और फोटो हमेशा के लिए हटाएँ?', 'Permanently delete the account and all their complaints, applications and photos?')}
                  confirmLabel={t('हाँ, हटाएँ', 'Yes, delete')}
                  onConfirm={() => { setNotice(''); remove.mutate(u.id, { onSuccess: () => setNotice(t(`${u.name} का खाता हटा दिया गया।`, `The account of ${u.name} was deleted.`)) }); }}
                />
              </Row>
            </Card>
          );
        })}
      </Loaded>
    </Screen>
  );
}

/**
 * Citizens cannot sign up themselves: staff create the account here (e.g. at the Panchayat office) and give the
 * citizen their mobile number + PIN for logging in.
 */
function NewCitizen({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const create = useCreateCitizen();
  const validate = useValidateCitizen();
  const errorText = useErrorText();
  const [form, setForm] = useState<CitizenForm>(EMPTY_CITIZEN);
  const [error, setError] = useState('');
  const [created, setCreated] = useState('');

  const submit = () => {
    const problem = validate(form, true);
    if (problem) return setError(problem);
    create.mutate({ ...form, name: form.name.trim(), family: form.family.trim() }, {
      onSuccess: (u) => {
        setCreated(t(
          `${u.name} का खाता बन गया। लॉगिन: ${u.mobile}, पिन: ${defaultPin(u.mobile)}। उन्हें लॉगिन के बाद पिन बदलने को कहें।`,
          `Account created for ${u.name}. Login: ${u.mobile}, PIN: ${defaultPin(u.mobile)}. Ask them to change the PIN after logging in.`,
        ));
        setForm(EMPTY_CITIZEN);
      },
      onError: (e) => setError(e instanceof ApiError && e.code === 'exists' ? t('यह मोबाइल नंबर पहले से पंजीकृत है।', 'This mobile number is already registered.') : errorText(e)),
    });
  };

  return (
    <Card style={{ gap: 12 }}>
      <Txt w="b" size={16} color={C.navy}>{t('नया नागरिक जोड़ें', 'Add a citizen')}</Txt>
      <Txt size={13} color={C.sub}>{t('नागरिक अपने मोबाइल नंबर से लॉगिन करेंगे। पहला पिन मोबाइल नंबर के आखिरी 4 अंक है, जिसे वे बाद में बदल सकते हैं।', 'The citizen logs in with their mobile number. The first PIN is the last 4 digits of the number; they can change it later.')}</Txt>
      <CitizenFields form={form} onChange={(patch) => { setForm({ ...form, ...patch }); setError(''); setCreated(''); }} mobileEditable />
      <ErrorText text={error} />
      <OkText text={created} />
      <Btn label={t('खाता बनाएँ', 'Create account')} icon="account-plus" color={C.green} busy={create.isPending} onPress={submit} />
      <Btn outline label={t('बंद करें', 'Close')} onPress={onClose} />
    </Card>
  );
}
