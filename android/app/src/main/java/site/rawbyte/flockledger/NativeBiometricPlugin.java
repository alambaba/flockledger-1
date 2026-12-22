package site.rawbyte.flockledger;

import android.os.Handler;
import android.os.Looper;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "NativeBiometric")
public class NativeBiometricPlugin extends Plugin {

    private static final int ALLOWED_BIOMETRICS =
        BiometricManager.Authenticators.BIOMETRIC_STRONG |
        BiometricManager.Authenticators.BIOMETRIC_WEAK;

    @PluginMethod
    public void checkAvailability(PluginCall call) {
        BiometricManager manager = BiometricManager.from(getContext());
        int bioResult = manager.canAuthenticate(ALLOWED_BIOMETRICS);
        int strongResult = manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG);
        int credResult = manager.canAuthenticate(
            ALLOWED_BIOMETRICS | BiometricManager.Authenticators.DEVICE_CREDENTIAL
        );

        boolean bioAvailable = bioResult == BiometricManager.BIOMETRIC_SUCCESS;
        boolean strongAvailable = strongResult == BiometricManager.BIOMETRIC_SUCCESS;
        boolean credAvailable = credResult == BiometricManager.BIOMETRIC_SUCCESS;

        JSObject ret = new JSObject();
        ret.put("available", bioAvailable);
        ret.put("strongAvailable", strongAvailable);
        ret.put("deviceCredentialAvailable", credAvailable);
        ret.put("statusCode", bioResult);
        ret.put("statusReason", mapBiometricErrorStatus(bioResult));
        call.resolve(ret);
    }

    @PluginMethod
    public void authenticate(PluginCall call) {
        FragmentActivity activity = getActivity();
        if (activity == null) {
            call.reject("ACTIVITY_UNAVAILABLE");
            return;
        }

        BiometricManager manager = BiometricManager.from(getContext());
        int bioStatus = manager.canAuthenticate(ALLOWED_BIOMETRICS);
        if (bioStatus != BiometricManager.BIOMETRIC_SUCCESS) {
            call.reject(mapBiometricErrorStatus(bioStatus));
            return;
        }

        String title = call.getString("title", "Verify Shepherd Payment");
        String subtitle = call.getString("subtitle", "Use Thumb Fingerprint or Face Unlock");
        String description = call.getString("description", "");
        String negativeText = call.getString("cancelText", "Cancel");

        Handler mainHandler = new Handler(Looper.getMainLooper());
        mainHandler.post(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) {
                call.reject("ACTIVITY_UNAVAILABLE");
                return;
            }

            final AtomicBoolean settled = new AtomicBoolean(false);
            Executor executor = ContextCompat.getMainExecutor(getContext());

            BiometricPrompt prompt = new BiometricPrompt(
                activity,
                executor,
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(
                        @NonNull BiometricPrompt.AuthenticationResult result
                    ) {
                        super.onAuthenticationSucceeded(result);
                        if (!settled.compareAndSet(false, true)) return;
                        JSObject ret = new JSObject();
                        ret.put("verified", true);
                        ret.put("authenticationType", result.getAuthenticationType());
                        ret.put("verifiedAtMillis", System.currentTimeMillis());
                        call.resolve(ret);
                    }

                    @Override
                    public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                        super.onAuthenticationError(errorCode, errString);
                        if (!settled.compareAndSet(false, true)) return;
                        if (
                            errorCode == BiometricPrompt.ERROR_USER_CANCELED ||
                            errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON ||
                            errorCode == BiometricPrompt.ERROR_CANCELED
                        ) {
                            call.reject("USER_CANCELLED");
                        } else if (errorCode == BiometricPrompt.ERROR_LOCKOUT || errorCode == BiometricPrompt.ERROR_LOCKOUT_PERMANENT) {
                            call.reject("BIOMETRIC_LOCKED_OUT|" + errString);
                        } else if (errorCode == BiometricPrompt.ERROR_NO_BIOMETRICS) {
                            call.reject("NOT_ENROLLED");
                        } else if (errorCode == BiometricPrompt.ERROR_HW_NOT_PRESENT || errorCode == BiometricPrompt.ERROR_HW_UNAVAILABLE) {
                            call.reject("NO_HARDWARE");
                        } else {
                            call.reject("BIOMETRIC_ERROR|" + errorCode + "|" + errString);
                        }
                    }

                    @Override
                    public void onAuthenticationFailed() {
                        super.onAuthenticationFailed();
                        // Keep prompt open so user can retry thumb/face recognition.
                    }
                }
            );

            BiometricPrompt.PromptInfo.Builder builder = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(title != null && !title.trim().isEmpty() ? title : "Verify Shepherd Payment")
                .setAllowedAuthenticators(ALLOWED_BIOMETRICS)
                .setNegativeButtonText(
                    negativeText != null && !negativeText.trim().isEmpty() ? negativeText : "Cancel"
                )
                .setConfirmationRequired(true);

            if (subtitle != null && !subtitle.trim().isEmpty()) {
                builder.setSubtitle(subtitle);
            }
            if (description != null && !description.trim().isEmpty()) {
                builder.setDescription(description);
            }

            try {
                prompt.authenticate(builder.build());
            } catch (Exception ex) {
                if (settled.compareAndSet(false, true)) {
                    call.reject("BIOMETRIC_START_FAILED|" + ex.getMessage());
                }
            }
        });
    }

    private String mapBiometricErrorStatus(int code) {
        switch (code) {
            case BiometricManager.BIOMETRIC_SUCCESS:
                return "AVAILABLE";
            case BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED:
                return "NOT_ENROLLED";
            case BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE:
                return "NO_HARDWARE";
            case BiometricManager.BIOMETRIC_ERROR_HW_UNAVAILABLE:
                return "HARDWARE_UNAVAILABLE";
            case BiometricManager.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED:
                return "SECURITY_UPDATE_REQUIRED";
            default:
                return "UNSUPPORTED";
        }
    }
}
