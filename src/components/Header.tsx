import { IonBackButton, IonButtons, IonHeader, IonTitle, IonToolbar } from '@ionic/react';
import { memo, ReactNode } from 'react';

interface HeaderProps {
  title: string;
  showBackButton?: boolean;
  /** More toolbars under the title. */
  children?: ReactNode;
}

export const Header = memo(({ title, showBackButton = true, children }: HeaderProps) => {
  return (
    <IonHeader>
      <IonToolbar>
        {showBackButton ? (
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home"></IonBackButton>
          </IonButtons>
        ) : null}

        <IonTitle>{title}</IonTitle>
      </IonToolbar>
      {children}
    </IonHeader>
  );
});
