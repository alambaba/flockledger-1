package site.rawbyte.flockledger;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.CommonStatusCodes;
import com.google.android.gms.tasks.Task;
import java.security.MessageDigest;

@CapacitorPlugin(name = "NativeGoogleAuth")
public class NativeGoogleAuthPlugin extends Plugin {

    private GoogleSignInClient buildClient(String serverClientId) {
        GoogleSignInOptions.Builder builder = new GoogleSignInOptions.Builder(
            GoogleSignInOptions.DEFAULT_SIGN_IN
        ).requestEmail();
        if (serverClientId != null && !serverClientId.trim().isEmpty()) {
            builder.requestIdToken(serverClientId.trim());
        }
        return GoogleSignIn.getClient(getActivity(), builder.build());
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        String serverClientId = call.getString("serverClientId", "");
        if (serverClientId == null || serverClientId.trim().isEmpty()) {
            call.reject("Missing serverClientId for Google Sign-In.");
            return;
        }
        GoogleSignInClient client = buildClient(serverClientId);
        // Sign out cached Play Services session first so the user always sees the Google account picker
        client.signOut().addOnCompleteListener(task -> {
            Intent signInIntent = client.getSignInIntent();
            startActivityForResult(call, signInIntent, "handleSignInResult");
        });
    }

    @ActivityCallback
    private void handleSignInResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        Intent data = result.getData();
        Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
        try {
            GoogleSignInAccount account = task.getResult(ApiException.class);
            String idToken = account != null ? account.getIdToken() : null;
            if (idToken == null || idToken.trim().isEmpty()) {
                JSObject sigs = computeSignatures();
                call.reject(
                    "MISSING_ID_TOKEN|sha1=" + sigs.getString("sha1", "")
                );
                return;
            }
            JSObject ret = new JSObject();
            ret.put("idToken", idToken);
            if (account.getEmail() != null) {
                ret.put("email", account.getEmail());
            }
            if (account.getDisplayName() != null) {
                ret.put("displayName", account.getDisplayName());
            }
            if (account.getPhotoUrl() != null) {
                ret.put("photoUrl", account.getPhotoUrl().toString());
            }
            call.resolve(ret);
        } catch (ApiException e) {
            int code = e.getStatusCode();
            if (code == CommonStatusCodes.CANCELED || code == 12501) {
                call.reject("USER_CANCELLED");
                return;
            }
            if (code == CommonStatusCodes.NETWORK_ERROR) {
                call.reject("NETWORK_ERROR");
                return;
            }
            if (code == CommonStatusCodes.DEVELOPER_ERROR || code == 12500) {
                JSObject sigs = computeSignatures();
                call.reject(
                    "SHA1_NOT_REGISTERED|code=" + code + "|sha1=" + sigs.getString("sha1", "")
                );
                return;
            }
            call.reject("GOOGLE_SIGN_IN_FAILED|code=" + code + "|" + e.getMessage());
        } catch (Exception e) {
            call.reject("GOOGLE_SIGN_IN_FAILED|" + e.getMessage());
        }
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        try {
            GoogleSignInClient client = GoogleSignIn.getClient(
                getActivity(),
                new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN).build()
            );
            client.signOut().addOnCompleteListener(task -> call.resolve());
        } catch (Exception e) {
            call.resolve();
        }
    }

    @PluginMethod
    public void getAppSignatures(PluginCall call) {
        call.resolve(computeSignatures());
    }

    private JSObject computeSignatures() {
        JSObject out = new JSObject();
        String pkg = getContext().getPackageName();
        out.put("packageName", pkg);
        out.put("sha1", "");
        out.put("sha256", "");
        try {
            PackageManager pm = getContext().getPackageManager();
            Signature[] signatures = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo info = pm.getPackageInfo(pkg, PackageManager.GET_SIGNING_CERTIFICATES);
                if (info.signingInfo != null) {
                    signatures = info.signingInfo.hasMultipleSigners()
                        ? info.signingInfo.getApkContentsSigners()
                        : info.signingInfo.getSigningCertificateHistory();
                }
            } else {
                @SuppressWarnings("deprecation")
                PackageInfo info = pm.getPackageInfo(pkg, PackageManager.GET_SIGNATURES);
                signatures = info.signatures;
            }
            if (signatures != null && signatures.length > 0) {
                byte[] certBytes = signatures[0].toByteArray();
                out.put("sha1", digestHex(certBytes, "SHA-1"));
                out.put("sha256", digestHex(certBytes, "SHA-256"));
            }
        } catch (Exception ignored) {
            // ignore signature read error
        }
        return out;
    }

    private String digestHex(byte[] bytes, String algorithm) throws Exception {
        MessageDigest md = MessageDigest.getInstance(algorithm);
        byte[] digest = md.digest(bytes);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < digest.length; i++) {
            if (i > 0) sb.append(':');
            sb.append(String.format("%02X", digest[i] & 0xFF));
        }
        return sb.toString();
    }
}
