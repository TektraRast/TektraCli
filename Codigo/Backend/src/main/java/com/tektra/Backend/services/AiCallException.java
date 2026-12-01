package com.tektra.Backend.services;

/**
 * Falha de um provedor de IA. {@code fallbackEligible} indica se o chat pode tentar o outro provedor.
 */
public class AiCallException extends RuntimeException {

    private final boolean fallbackEligible;

    public AiCallException(String message, boolean fallbackEligible) {
        super(message);
        this.fallbackEligible = fallbackEligible;
    }

    public AiCallException(String message, boolean fallbackEligible, Throwable cause) {
        super(message, cause);
        this.fallbackEligible = fallbackEligible;
    }

    public boolean fallbackEligible() {
        return fallbackEligible;
    }
}
