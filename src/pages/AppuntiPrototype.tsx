// PROTOTYPE, throwaway: do not merge into master. See issue 27.
// Question: where do the Appunti live, how do they look, and is pinning worth it?
// Variants on the existing /list route, switchable via ?variant=A|B|C|D. D also changes Home and Aggiungi. Fake data, in memory only.
import { ReactNode, useEffect, useState } from 'react';
import {
  IonAlert,
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonChip,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonText,
  IonTextarea,
  IonThumbnail,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/react';
import { add, arrowBack, checkmark, chevronBack, chevronForward, close, documentTextOutline, pencil, pin, pinOutline, trashOutline } from 'ionicons/icons';
import { useHistory, useLocation } from 'react-router-dom';
import Jumbotron from '../ui/Jumbotron';
import { colors } from '../types/Color';
import { getDateToString, getStringToDate } from '../utils/dateUtils';
import { Maintenance } from '../types/MaintenanceType';
import { emojisIcon } from '../types/Icon';
import { ListItem } from '../components/ListItem';
import '../ui/CardMaitenanceDetail.css';
import { Appunto, fakeAppunti, removeAppunto, saveAppunto, setPrototype, togglePin, usePrototype } from './appuntiPrototypeStore';

const MAX = 2000;

type Shared = {
  appunti: Appunto[];
  canPin: boolean;
  save: (id: number | null, testo: string) => void;
  remove: (id: number) => void;
  togglePin: (id: number) => void;
};
type VariantProps = Shared & { maintenanceList: ReactNode; maintenances: Maintenance[]; onMaintenanceDelete: () => void };

const clamp = (lines: number) =>
  ({ display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden', whiteSpace: 'pre-wrap', margin: 0 }) as const;

const Empty = ({ how }: { how: string }) => (
  <IonCard>
    <IonCardContent className="ion-text-center">
      <h2>Non ci sono Appunti</h2>
      <p>Scrivi qui quello che vuoi ricordare della tua auto. {how}</p>
    </IonCardContent>
  </IonCard>
);

const ConfirmDelete = ({ id, onClose, onConfirm }: { id: number | null; onClose: () => void; onConfirm: (id: number) => void }) => (
  <IonAlert
    isOpen={id !== null}
    header="Attenzione"
    message="Sei sicuro di voler eliminare questo appunto?"
    buttons={[
      { text: 'Annulla', role: 'cancel' },
      { text: 'Elimina', role: 'destructive', handler: () => id !== null && onConfirm(id) },
    ]}
    onDidDismiss={onClose}
  />
);

const Selector = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
  <IonHeader>
    <IonToolbar>
      <IonButtons slot="start">
        <IonBackButton defaultHref="/home" />
      </IonButtons>
      <IonTitle>Lista</IonTitle>
    </IonToolbar>
    <IonToolbar>
      <IonSegment value={value} onIonChange={(e) => onChange(String(e.detail.value))}>
        <IonSegmentButton value="manutenzioni">
          <IonLabel>Manutenzioni</IonLabel>
        </IonSegmentButton>
        <IonSegmentButton value="appunti">
          <IonLabel>Appunti</IonLabel>
        </IonSegmentButton>
      </IonSegment>
    </IonToolbar>
  </IonHeader>
);

/** Full-screen editor: a modal in A, a page in C. */
const Editor = ({
  appunto,
  closeIcon,
  canPin,
  save,
  remove,
  togglePin,
  onClose,
}: Omit<Shared, 'appunti'> & { appunto: Appunto | null; closeIcon: string; onClose: () => void }) => {
  const [testo, setTesto] = useState(appunto?.testo ?? '');
  const [leaving, setLeaving] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const dirty = testo !== (appunto?.testo ?? '');
  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton aria-label="Chiudi" onClick={() => (dirty ? setLeaving(true) : onClose())}>
              <IonIcon slot="icon-only" icon={closeIcon} />
            </IonButton>
          </IonButtons>
          <IonTitle>{appunto ? 'Appunto' : 'Nuovo appunto'}</IonTitle>
          {appunto && (
            <IonButtons slot="end">
              {canPin && (
                <IonButton aria-label={appunto.fissato ? 'Non fissare più' : 'Fissa in alto'} onClick={() => togglePin(appunto.id)}>
                  <IonIcon slot="icon-only" icon={appunto.fissato ? pin : pinOutline} />
                </IonButton>
              )}
              <IonButton aria-label="Elimina" color="danger" onClick={() => setDeleting(appunto.id)}>
                <IonIcon slot="icon-only" icon={trashOutline} />
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {appunto && <IonNote>Modificato il {getDateToString(appunto.modificato)}</IonNote>}
        <IonTextarea
          aria-label="Testo"
          placeholder="Scrivi qui…"
          autoGrow
          rows={8}
          counter
          maxlength={MAX}
          value={testo}
          onIonInput={(e) => setTesto(e.detail.value ?? '')}
        />
        <IonButton
          expand="full"
          disabled={!testo.trim() || !dirty}
          onClick={() => {
            save(appunto?.id ?? null, testo);
            onClose();
          }}>
          Salva
        </IonButton>
      </IonContent>
      <IonAlert
        isOpen={leaving}
        header="Attenzione"
        message="Il testo non è salvato. Vuoi uscire lo stesso?"
        buttons={[
          { text: 'Continua a scrivere', role: 'cancel' },
          { text: 'Esci senza salvare', role: 'destructive', handler: onClose },
        ]}
        onDidDismiss={() => setLeaving(false)}
      />
      <ConfirmDelete
        id={deleting}
        onClose={() => setDeleting(null)}
        onConfirm={(id) => {
          remove(id);
          onClose();
        }}
      />
    </>
  );
};

/** A: selector, cards on the gradient, floating + button, editor in a modal. */
const VariantA = ({ maintenanceList, ...shared }: VariantProps) => {
  const [section, setSection] = useState('appunti');
  const [open, setOpen] = useState<number | 'new' | null>(null);
  const { appunti, canPin } = shared;
  return (
    <>
      <Selector value={section} onChange={setSection} />
      <IonContent>
        {section === 'manutenzioni' ? (
          maintenanceList
        ) : (
          <Jumbotron>
            <div style={{ position: 'relative', zIndex: 2, paddingBottom: '120px' }}>
              {appunti.length === 0 && <Empty how="Tocca + per aggiungerne uno." />}
              {appunti.map((a) => (
                <IonCard key={a.id} button onClick={() => setOpen(a.id)}>
                  <IonCardContent>
                    <p style={{ ...clamp(5), color: colors.dark }}>{a.testo}</p>
                    <IonNote style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px' }}>
                      {getDateToString(a.modificato)}
                      {canPin && a.fissato && <IonIcon icon={pin} aria-label="Fissato" />}
                    </IonNote>
                  </IonCardContent>
                </IonCard>
              ))}
            </div>
          </Jumbotron>
        )}
        {section === 'appunti' && (
          <IonFab slot="fixed" vertical="bottom" horizontal="end">
            <IonFabButton aria-label="Aggiungi appunto" onClick={() => setOpen('new')}>
              <IonIcon icon={add} />
            </IonFabButton>
          </IonFab>
        )}
      </IonContent>
      <IonModal isOpen={open !== null} backdropDismiss={false} onDidDismiss={() => setOpen(null)}>
        {open !== null && (
          <Editor key={open} {...shared} appunto={appunti.find((a) => a.id === open) ?? null} closeIcon={close} onClose={() => setOpen(null)} />
        )}
      </IonModal>
    </>
  );
};

/** B: selector, compact rows, writing box always on top, everything happens in place. */
const VariantB = ({ maintenanceList, appunti, canPin, save, remove, togglePin }: VariantProps) => {
  const [section, setSection] = useState('appunti');
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  return (
    <>
      <Selector value={section} onChange={setSection} />
      <IonContent color={section === 'appunti' ? 'light' : undefined}>
        {section === 'manutenzioni' ? (
          maintenanceList
        ) : (
          <div style={{ paddingBottom: '120px' }}>
            <IonList inset>
              <IonItem lines="none">
                <IonTextarea
                  aria-label="Nuovo appunto"
                  placeholder="Scrivi un appunto…"
                  autoGrow
                  rows={1}
                  maxlength={MAX}
                  value={draft}
                  onIonInput={(e) => setDraft(e.detail.value ?? '')}
                />
                <IonButton
                  slot="end"
                  fill="clear"
                  disabled={!draft.trim()}
                  onClick={() => {
                    save(null, draft);
                    setDraft('');
                  }}>
                  Salva
                </IonButton>
              </IonItem>
            </IonList>
            {appunti.length === 0 && <Empty how="Usa il riquadro in alto." />}
            {appunti.length > 0 && (
              <IonList inset>
                {appunti.map((a) =>
                  open === a.id ? (
                    <IonItem key={a.id}>
                      <div style={{ width: '100%', padding: '12px 0' }}>
                        <IonNote>Modificato il {getDateToString(a.modificato)}</IonNote>
                        {edit === null ? (
                          <p style={{ whiteSpace: 'pre-wrap', userSelect: 'text' }}>{a.testo}</p>
                        ) : (
                          <IonTextarea aria-label="Testo" autoGrow counter maxlength={MAX} value={edit} onIonInput={(e) => setEdit(e.detail.value ?? '')} />
                        )}
                        {edit === null ? (
                          <>
                            <IonButton fill="clear" size="small" onClick={() => setEdit(a.testo)}>
                              Modifica
                            </IonButton>
                            {canPin && (
                              <IonButton fill="clear" size="small" onClick={() => togglePin(a.id)}>
                                {a.fissato ? 'Non fissare' : 'Fissa'}
                              </IonButton>
                            )}
                            <IonButton fill="clear" size="small" color="danger" onClick={() => setDeleting(a.id)}>
                              Elimina
                            </IonButton>
                            <IonButton fill="clear" size="small" color="medium" onClick={() => setOpen(null)}>
                              Chiudi
                            </IonButton>
                          </>
                        ) : (
                          <>
                            <IonButton
                              size="small"
                              disabled={!edit.trim()}
                              onClick={() => {
                                save(a.id, edit);
                                setEdit(null);
                              }}>
                              Salva
                            </IonButton>
                            <IonButton fill="clear" size="small" color="medium" onClick={() => setEdit(null)}>
                              Annulla
                            </IonButton>
                          </>
                        )}
                      </div>
                    </IonItem>
                  ) : (
                    // Another row cannot open while one is being edited: its text would be lost.
                    <IonItem key={a.id} button detail={false} disabled={edit !== null} onClick={() => setOpen(a.id)}>
                      {canPin && a.fissato && <IonIcon slot="start" icon={pin} aria-label="Fissato" />}
                      <IonLabel>
                        <p style={{ ...clamp(2), color: colors.dark }}>{a.testo}</p>
                      </IonLabel>
                      <IonNote slot="end" style={{ fontSize: '0.75em' }}>
                        {getDateToString(a.modificato)}
                      </IonNote>
                    </IonItem>
                  ),
                )}
              </IonList>
            )}
          </div>
        )}
      </IonContent>
      <ConfirmDelete id={deleting} onClose={() => setDeleting(null)} onConfirm={remove} />
    </>
  );
};

/** C: Lista stays as it is, a button in its header opens a separate diary page, then an editor page. */
const VariantC = ({ maintenanceList, ...shared }: VariantProps) => {
  const history = useHistory();
  const page = new URLSearchParams(useLocation().search).get('page');
  const go = (next?: string) => history.push(`/list?variant=C${next ? `&page=${next}` : ''}`);
  const { appunti, canPin } = shared;

  if (!page)
    return (
      <>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonBackButton defaultHref="/home" />
            </IonButtons>
            <IonTitle>Lista Manutenzioni</IonTitle>
            <IonButtons slot="end">
              <IonButton onClick={() => go('appunti')}>
                <IonIcon slot="start" icon={documentTextOutline} />
                Appunti
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonContent fullscreen>{maintenanceList}</IonContent>
      </>
    );

  if (page !== 'appunti')
    return <Editor key={page} {...shared} appunto={appunti.find((a) => String(a.id) === page) ?? null} closeIcon={arrowBack} onClose={() => go('appunti')} />;

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton aria-label="Indietro" onClick={() => go()}>
              <IonIcon slot="icon-only" icon={arrowBack} />
            </IonButton>
          </IonButtons>
          <IonTitle>Appunti</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => go('new')}>
              <IonIcon slot="start" icon={add} />
              Nuovo
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div style={{ paddingBottom: '120px' }}>
          {appunti.length === 0 && <Empty how="Tocca Nuovo in alto." />}
          {appunti.map((a) => (
            <div
              key={a.id}
              role="button"
              tabIndex={0}
              onClick={() => go(String(a.id))}
              onKeyDown={(e) => e.key === 'Enter' && go(String(a.id))}
              className="ion-margin"
              style={{ borderLeft: `3px solid ${colors.primary}`, paddingLeft: '16px', cursor: 'pointer' }}>
              <IonNote color="primary">
                <strong>{getDateToString(a.modificato)}</strong> {canPin && a.fissato && <IonIcon icon={pin} aria-label="Fissato" />}
              </IonNote>
              <p style={{ ...clamp(8), paddingTop: '4px', lineHeight: 1.5 }}>{a.testo}</p>
            </div>
          ))}
        </div>
      </IonContent>
    </>
  );
};

type Filter = 'tutto' | 'manutenzioni' | 'appunti';
const filters: { key: Filter; label: string }[] = [
  { key: 'tutto', label: 'Tutto' },
  { key: 'manutenzioni', label: 'Manutenzioni' },
  { key: 'appunti', label: 'Appunti' },
];

// Paper look: a pale tint of colors.warning, a folded corner and a shadow.
const FOLD = '14px';
const paperTint = (percent: number) => `color-mix(in srgb, ${colors.warning} ${percent}%, ${colors.white})`;
const paper = {
  '--background': `linear-gradient(315deg, ${paperTint(45)} calc(${FOLD} * 1.414), ${paperTint(14)} calc(${FOLD} * 1.414))`,
  clipPath: `polygon(0 0, 100% 0, 100% calc(100% - ${FOLD}), calc(100% - ${FOLD}) 100%, 0 100%)`,
  borderRadius: '4px',
} as React.CSSProperties;
// clip-path also cuts a box-shadow, so the shadow sits on the wrapper.
const paperShadow = { filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.35))' };

/** Same look and buttons as ListItem. A tap shows the whole text in place. */
const AppuntoRow = ({ appunto, onDelete }: { appunto: Appunto; onDelete: () => void }) => {
  const history = useHistory();
  const [open, setOpen] = useState(false);
  return (
    <div style={paperShadow}>
      <IonItem className="maintenance-list" lines="none" style={paper}>
        <IonIcon slot="start" icon={documentTextOutline} color="primary" style={{ fontSize: '40px', width: '56px' }} />
        <IonLabel onClick={() => setOpen(!open)}>
          <h2>Appunto</h2>
          <IonText>
            <p>
              {emojisIcon.calendar}
              {getDateToString(appunto.modificato)}
            </p>
          </IonText>
          <p style={{ ...(open ? { whiteSpace: 'pre-wrap' } : clamp(4)), color: colors.dark }}>{appunto.testo}</p>
        </IonLabel>
        <div slot="end" className="maintenance-buttons">
          <IonButton fill="clear" size="small" aria-label="Modifica" onClick={() => history.push(`/newItem?appunto=${appunto.id}`)}>
            <IonIcon icon={pencil} color="primary" />
          </IonButton>
          <IonButton fill="clear" size="small" aria-label="Elimina" onClick={onDelete}>
            <IonIcon icon={trashOutline} color="danger" />
          </IonButton>
        </div>
      </IonItem>
    </div>
  );
};

/** D: Maintenances and Appunti in one list by date, with filters. */
const VariantD = ({ maintenances, onMaintenanceDelete, appunti }: VariantProps) => {
  const wanted = new URLSearchParams(useLocation().search).get('filtro') as Filter | null;
  const [filter, setFilter] = useState<Filter>(wanted ?? 'tutto');
  const [deleting, setDeleting] = useState<number | null>(null);
  useEffect(() => {
    if (wanted) setFilter(wanted);
  }, [wanted]);

  const rows = [
    ...(filter === 'appunti'
      ? []
      : maintenances.map((m) => ({
          date: getStringToDate(m.data).getTime(),
          row: <ListItem key={m._id} maintenance={m} onDelete={onMaintenanceDelete} />,
        }))),
    ...(filter === 'manutenzioni'
      ? []
      : appunti.map((a) => ({ date: a.modificato.getTime(), row: <AppuntoRow key={a.id} appunto={a} onDelete={() => setDeleting(a.id)} /> }))),
  ].sort((a, b) => b.date - a.date);

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" />
          </IonButtons>
          <IonTitle>Lista</IonTitle>
        </IonToolbar>
        <IonToolbar>
          <div className="ion-padding-horizontal">
            {filters.map(({ key, label }) => (
              <IonChip key={key} color="primary" outline={filter !== key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {filter === key && <IonIcon icon={checkmark} />}
                <IonLabel>{label}</IonLabel>
              </IonChip>
            ))}
          </div>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <Jumbotron>
          <IonList inset style={{ backgroundColor: 'transparent', position: 'relative', zIndex: 2, paddingBottom: '100px' }}>
            {rows.map(({ row }) => row)}
          </IonList>
          {rows.length === 0 && <Empty how="Tocca Aggiungi in basso." />}
        </Jumbotron>
      </IonContent>
      <ConfirmDelete id={deleting} onClose={() => setDeleting(null)} onConfirm={removeAppunto} />
    </>
  );
};

/** D, Home: the last Appunto, as a card like the others. */
export const LastAppuntoCard = () => {
  const history = useHistory();
  const { appunti } = usePrototype();
  const last = [...appunti].sort((a, b) => b.modificato.getTime() - a.modificato.getTime())[0];
  if (!last) return null;
  return (
    <div style={{ position: 'relative', zIndex: 2, ...paperShadow }}>
      <IonCard className="my-ion-card" data-clickable="true" style={paper} onClick={() => history.push(`/newItem?appunto=${last.id}`)}>
        <IonThumbnail className="header-icon">
          <IonIcon icon={documentTextOutline} style={{ width: '100%', height: '100%' }} />
        </IonThumbnail>
        <IonCardHeader>
          <IonCardTitle className="my-ion-card-title">Ultimo appunto</IonCardTitle>
          <IonCardSubtitle className="my-ion-card-subtitle">{getDateToString(last.modificato)}</IonCardSubtitle>
        </IonCardHeader>
        <IonCardContent className="my-ion-card-content">
          <span style={{ ...clamp(3), color: colors.dark }}>{last.testo}</span>
          <IonButton
            fill="clear"
            size="small"
            style={{ alignSelf: 'flex-start', marginLeft: '-8px' }}
            onClick={(e) => {
              e.stopPropagation();
              history.push('/list?variant=D&filtro=appunti');
            }}>
            Vedi tutti ({appunti.length})
          </IonButton>
        </IonCardContent>
      </IonCard>
    </div>
  );
};

const AppuntoForm = ({ appunto }: { appunto: Appunto | null }) => {
  const [testo, setTesto] = useState(appunto?.testo ?? '');
  const [toast, setToast] = useState('');
  return (
    <IonContent color="light">
      <IonList inset>
        <IonItem>
          <IonTextarea
            label="Appunto"
            labelPlacement="floating"
            placeholder="Scrivi quello che vuoi ricordare della tua auto..."
            autoGrow
            rows={8}
            counter
            maxlength={MAX}
            value={testo}
            onIonInput={(e) => setTesto(e.detail.value ?? '')}
          />
        </IonItem>
      </IonList>
      <IonButton
        expand="full"
        className="ion-margin"
        disabled={!testo.trim()}
        onClick={() => {
          saveAppunto(appunto?.id ?? null, testo);
          setToast(appunto ? 'Appunto modificato con successo!' : 'Appunto aggiunto con successo!');
          if (!appunto) setTesto('');
        }}>
        <IonIcon slot="start" icon={appunto ? pencil : add} />
        {appunto ? 'Modifica Appunto' : 'Aggiungi Appunto'}
      </IonButton>
      <IonToast isOpen={toast !== ''} onDidDismiss={() => setToast('')} message={toast} duration={3000} color="success" />
    </IonContent>
  );
};

/** D, Aggiungi: the user first picks what to write. Editing an Appunto uses the same page, like a Maintenance. */
export const AddPagePrototype = ({ maintenanceForm }: { maintenanceForm: ReactNode }) => {
  const id = new URLSearchParams(useLocation().search).get('appunto');
  const { appunti } = usePrototype();
  const [kind, setKind] = useState('manutenzione');
  const appunto = appunti.find((a) => String(a.id) === id) ?? null;
  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" />
          </IonButtons>
          <IonTitle>{appunto ? 'Modifica Appunto' : 'Aggiungi'}</IonTitle>
        </IonToolbar>
        {!appunto && (
          <IonToolbar>
            <IonSegment value={kind} onIonChange={(e) => setKind(String(e.detail.value))}>
              <IonSegmentButton value="manutenzione">
                <IonLabel>Manutenzione</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="appunto">
                <IonLabel>Appunto</IonLabel>
              </IonSegmentButton>
            </IonSegment>
          </IonToolbar>
        )}
      </IonHeader>
      {appunto || kind === 'appunto' ? <AppuntoForm key={appunto?.id ?? 'new'} appunto={appunto} /> : maintenanceForm}
    </>
  );
};

const variants = [
  { key: 'A', name: 'Selettore + schede', Component: VariantA },
  { key: 'B', name: 'Selettore + righe', Component: VariantB },
  { key: 'C', name: 'Pagina separata', Component: VariantC },
  { key: 'D', name: 'Lista unica', Component: VariantD },
];

export const PrototypeBar = ({ path }: { path: string }) => {
  const history = useHistory();
  const { variant, appunti, canPin, homeTop } = usePrototype();
  const index = Math.max(
    0,
    variants.findIndex((v) => v.key === variant),
  );
  const { key, name } = variants[index];
  const step = (by: number) => history.push(`/list?variant=${variants[(index + by + variants.length) % variants.length].key}`);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ionic keeps the other tabs mounted: only the visible page may answer.
      if (window.location.pathname !== path) return;
      if ((e.target as HTMLElement).closest('input, textarea, [contenteditable], ion-segment, ion-modal')) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const barButton = { background: 'none', color: colors.white, padding: '6px', fontSize: '12px' };
  return (
    <div
      style={{
        position: 'absolute',
        bottom: '8px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1000,
        width: '216px',
        background: colors.dark,
        color: colors.white,
        borderRadius: '16px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
        fontSize: '12px',
      }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button style={{ ...barButton, fontSize: '18px' }} aria-label="Variante precedente" onClick={() => step(-1)}>
          <IonIcon icon={chevronBack} />
        </button>
        <strong>
          {key} ({name})
        </strong>
        <button style={{ ...barButton, fontSize: '18px' }} aria-label="Variante successiva" onClick={() => step(1)}>
          <IonIcon icon={chevronForward} />
        </button>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-around', borderTop: '1px solid rgba(255, 255, 255, 0.2)' }}>
        {key === 'D' ? (
          <button style={barButton} onClick={() => setPrototype({ homeTop: !homeTop })}>
            In Home: {homeTop ? 'sopra' : 'sotto'}
          </button>
        ) : (
          <button style={barButton} onClick={() => setPrototype({ canPin: !canPin })}>
            Fissa: {canPin ? 'sì' : 'no'}
          </button>
        )}
        <button style={barButton} onClick={() => setPrototype({ appunti: appunti.length ? [] : fakeAppunti })}>
          {appunti.length ? `Svuota (${appunti.length})` : 'Riempi'}
        </button>
      </div>
    </div>
  );
};

const AppuntiPrototype = ({
  variant,
  ...list
}: {
  variant: string;
  maintenanceList: ReactNode;
  maintenances: Maintenance[];
  onMaintenanceDelete: () => void;
}) => {
  const { appunti, canPin } = usePrototype();
  const { Component } = variants.find((v) => v.key === variant) ?? variants[0];
  useEffect(() => setPrototype({ variant }), [variant]);

  const sorted = [...appunti].sort((a, b) => (canPin ? Number(b.fissato) - Number(a.fissato) : 0) || b.modificato.getTime() - a.modificato.getTime());
  return (
    <>
      <Component {...list} appunti={sorted} canPin={canPin} save={saveAppunto} remove={removeAppunto} togglePin={togglePin} />
      <PrototypeBar path="/list" />
    </>
  );
};

export default AppuntiPrototype;
