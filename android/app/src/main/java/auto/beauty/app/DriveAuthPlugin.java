package auto.beauty.app;

import android.accounts.Account;
import android.app.Activity;
import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationClient;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.ClearTokenRequest;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.CommonStatusCodes;
import com.google.android.gms.common.api.Scope;
import com.google.android.gms.tasks.Tasks;
import java.util.Collections;
import java.util.concurrent.TimeUnit;

/**
 * Gives the web app a short-lived access token for the Drive files it creates. Nothing is stored here.
 * Rejects with the code CANCELLED, OFFLINE, DENIED or FAILED.
 */
@CapacitorPlugin(name = "DriveAuth")
public class DriveAuthPlugin extends Plugin {

    private static final String DRIVE_FILE_SCOPE = "https://www.googleapis.com/auth/drive.file";

    // Covers only the calls to Play services, not the time the user spends in the Google window.
    private static final long TIME_LIMIT_SECONDS = 30;

    private ActivityResultLauncher<IntentSenderRequest> launcher;
    private PluginCall pending;

    @Override
    public void load() {
        launcher = bridge.registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), this::onGoogleWindowClosed);
    }

    @PluginMethod
    public void authorize(PluginCall call) {
        String rejectedToken = call.getString("rejectedToken");
        if (rejectedToken == null) {
            requestToken(call);
            return;
        }
        // Play services would return the same cached token again. If clearing fails, Drive refuses it once more.
        Tasks.withTimeout(
            client().clearToken(ClearTokenRequest.builder().setToken(rejectedToken).build()),
            TIME_LIMIT_SECONDS,
            TimeUnit.SECONDS
        ).addOnCompleteListener(task -> requestToken(call));
    }

    private AuthorizationClient client() {
        return Identity.getAuthorizationClient(getActivity());
    }

    private void requestToken(PluginCall call) {
        AuthorizationRequest.Builder request = AuthorizationRequest.builder()
            .setRequestedScopes(Collections.singletonList(new Scope(DRIVE_FILE_SCOPE)));
        String account = call.getString("account");
        if (Boolean.TRUE.equals(call.getBoolean("chooseAccount"))) {
            request.setPrompt(AuthorizationRequest.Prompt.SELECT_ACCOUNT);
        } else if (account != null) {
            request.setAccount(new Account(account, "com.google"));
        }

        Tasks.withTimeout(client().authorize(request.build()), TIME_LIMIT_SECONDS, TimeUnit.SECONDS)
            .addOnSuccessListener(result -> {
                if (result.hasResolution()) {
                    pending = call;
                    launcher.launch(new IntentSenderRequest.Builder(result.getPendingIntent().getIntentSender()).build());
                } else {
                    resolve(call, result);
                }
            })
            .addOnFailureListener(error -> reject(call, error));
    }

    private void onGoogleWindowClosed(ActivityResult result) {
        PluginCall call = pending;
        pending = null;
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_CANCELED && result.getData() == null) {
            call.reject("Google window closed", "CANCELLED");
            return;
        }
        try {
            resolve(call, client().getAuthorizationResultFromIntent(result.getData()));
        } catch (ApiException error) {
            reject(call, error);
        }
    }

    private void resolve(PluginCall call, AuthorizationResult result) {
        if (result.getAccessToken() == null || !result.getGrantedScopes().contains(DRIVE_FILE_SCOPE)) {
            call.reject("Drive permission not granted", "DENIED");
            return;
        }
        JSObject data = new JSObject();
        data.put("accessToken", result.getAccessToken());
        call.resolve(data);
    }

    private void reject(PluginCall call, Exception error) {
        String code = "FAILED";
        if (error instanceof ApiException) {
            int status = ((ApiException) error).getStatusCode();
            if (status == CommonStatusCodes.CANCELED) code = "CANCELLED";
            if (status == CommonStatusCodes.NETWORK_ERROR) code = "OFFLINE";
        }
        call.reject(error.getMessage(), code, error);
    }
}
