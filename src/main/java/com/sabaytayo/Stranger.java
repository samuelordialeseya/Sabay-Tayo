package com.sabaytayo;

// Represents the seatmate stranger on the bus.
public class Stranger extends Character {

    // Stays false until she introduces herself in S05A; Cold Lane keeps her nameplate as "Stranger".
    private boolean nameKnown = false;

    public Stranger(Pronouns pronouns) {
        super("Amara", pronouns);
    }

    public Stranger(String name, Pronouns pronouns) {
        super((name == null || name.trim().isEmpty()) ? "Amara" : name.trim(), pronouns);
    }

    public boolean isNameKnown() {
        return nameKnown;
    }

    public void setNameKnown(boolean nameKnown) {
        this.nameKnown = nameKnown;
    }

    // Returns "Stranger" before introductions, or her actual name once she introduces herself.
    public String getDisplayName() {
        return nameKnown ? getName() : "Stranger";
    }
}
