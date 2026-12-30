import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonRouterOutlet, IonApp } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import '@ionic/react/css/core.css';

import { setupIonicReact } from '@ionic/react';

setupIonicReact();
import { Route, Redirect, useHistory } from 'react-router';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';
/**
 * Ionic Dark Theme
 * -----------------------------------------------------
 * For more information, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

// import '@ionic/react/css/palettes/dark.always.css';
// import '@ionic/react/css/palettes/dark.class.css';
// import '@ionic/react/css/palettes/dark.system.css';

/* Theme variables */
// import './theme/variables.css';

import { homeOutline, addCircleOutline, listOutline, settingsOutline, informationOutline, speedometerOutline } from 'ionicons/icons';
import './tab.css';
import ListCarMaintenance from './pages/ListCarMaintenance';

import NewMaintenance from './pages/NewMaintenance';

import { Capacitor } from '@capacitor/core';

import Setting from './pages/Setting';
import NewManualKmPage from './pages/NewManualKmPage';

import HomePage from './pages/HomePage';
import { DatabaseProvider } from './services/database/DatabaseProvider';
import InfoPage from './pages/InfoPage';
import UpdateMaitenance from './pages/UpdateMaitenance';
import UpdateNote from './pages/UpdateNote';
import UpdateDueDate from './pages/UpdateDueDate';

setupIonicReact({ mode: 'md' });

export const platform = Capacitor.getPlatform();

const MainTabs: React.FC = () => {
  const history = useHistory();

  return (
    <IonTabs>
      <IonRouterOutlet>
        <Redirect exact path="/" to="/home" />
        <Route path="/home" component={HomePage} exact={true} />
        <Route path="/newItem" component={NewMaintenance} exact={true} />
        <Route path="/newItem/edit/:id" component={UpdateMaitenance} exact={true} />
        <Route path="/newItem/note/:id" component={UpdateNote} exact={true} />
        <Route path="/newItem/dueDate/:id" component={UpdateDueDate} exact={true} />
        <Route path="/list" component={ListCarMaintenance} exact={true} />
        <Route path="/newManualkm" component={NewManualKmPage} exact={true} />
        <Route path="/settings" component={Setting} exact={true} />
        <Route path="/info" component={InfoPage} exact={true} />
      </IonRouterOutlet>

      <IonTabBar slot="bottom">
        <IonTabButton tab="home" href="/home">
          <IonIcon icon={homeOutline} />
          <IonLabel>Home</IonLabel>
        </IonTabButton>

        <IonTabButton tab="list" href="/list">
          <IonIcon icon={listOutline} />
          <IonLabel>Lista</IonLabel>
        </IonTabButton>

        <IonTabButton
          tab="newItem"
          onClick={() =>
            history.push({
              pathname: `/newItem`,
            })
          }>
          <IonIcon icon={addCircleOutline} />
          <IonLabel>Aggiungi</IonLabel>
        </IonTabButton>

        <IonTabButton tab="newkm" href="/newManualkm">
          <IonIcon icon={speedometerOutline} />
          <IonLabel>KM</IonLabel>
        </IonTabButton>

        <IonTabButton tab="settings" href="/settings">
          <IonIcon icon={settingsOutline} />
          <IonLabel>Impostazioni</IonLabel>
        </IonTabButton>

        <IonTabButton tab="info" href="/info">
          <IonIcon icon={informationOutline} />
          <IonLabel>Info</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  );
};

function App() {
  return (
    <DatabaseProvider>
      <IonApp>
        <IonReactRouter>
          <MainTabs />
        </IonReactRouter>
      </IonApp>
    </DatabaseProvider>
  );
}

export default App;
