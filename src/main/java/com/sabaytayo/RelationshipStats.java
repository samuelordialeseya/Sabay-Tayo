package com.sabaytayo;

import java.util.Arrays;

// This class manages and clamps the four relationship stats between the player and stranger.
public class RelationshipStats {

    // Constants for the index of each stat
    public static final int TRUST = 0;
    public static final int ATTRACTION = 1;
    public static final int RESPECT = 2;
    public static final int ANNOYANCE = 3;

    // Stat labels used for the ending screen and debugging
    private static final String[] LABELS = {
        "Trust", "Attraction", "Respect", "Annoyance"
    };

    // Array storing the current values: [Trust, Attraction, Respect, Annoyance]
    private int[] values;

    // S08 climax flags so endings always match the final dialogue that actually played
    private boolean exchangedInstagram = false;
    private boolean rodeToLucena = false;
    private boolean strangerWalkedOut = false;

    // Constructor setting the starting values: Trust 40, Attraction 30, Respect 40, Annoyance 10
    public RelationshipStats() {
        this.values = new int[] { 40, 30, 40, 10 };
    }

    // Clamps any stat to the allowed range of 0 to 100
    private int clamp(int value) {
        return Math.max(0, Math.min(100, value));
    }

    // Bounded adjusters
    public void adjustTrust(int amount) {
        values[TRUST] = clamp(values[TRUST] + amount);
    }

    public void adjustAttraction(int amount) {
        values[ATTRACTION] = clamp(values[ATTRACTION] + amount);
    }

    public void adjustRespect(int amount) {
        values[RESPECT] = clamp(values[RESPECT] + amount);
    }

    public void adjustAnnoyance(int amount) {
        values[ANNOYANCE] = clamp(values[ANNOYANCE] + amount);
    }

    // Returns the value of a specific stat
    public int get(int stat) {
        if (stat < 0 || stat >= values.length) {
            throw new IllegalArgumentException("Invalid stat index: " + stat);
        }
        return values[stat];
    }

    public int getTrust() {
        return values[TRUST];
    }

    public int getAttraction() {
        return values[ATTRACTION];
    }

    public int getRespect() {
        return values[RESPECT];
    }

    public int getAnnoyance() {
        return values[ANNOYANCE];
    }

    public boolean hasExchangedInstagram() {
        return exchangedInstagram;
    }

    public void setExchangedInstagram(boolean exchangedInstagram) {
        this.exchangedInstagram = exchangedInstagram;
    }

    public boolean hasRiddenToLucena() {
        return rodeToLucena;
    }

    public void setRodeToLucena(boolean rodeToLucena) {
        this.rodeToLucena = rodeToLucena;
    }

    public boolean hasStrangerWalkedOut() {
        return strangerWalkedOut;
    }

    public void setStrangerWalkedOut(boolean strangerWalkedOut) {
        this.strangerWalkedOut = strangerWalkedOut;
    }

    // Clears S08 climax flags before re-evaluating the final scene
    public void resetEndingFlags() {
        this.exchangedInstagram = false;
        this.rodeToLucena = false;
        this.strangerWalkedOut = false;
    }

    // Returns a copy of the current stats array
    public int[] snapshot() {
        return Arrays.copyOf(values, values.length);
    }

    // Restores all 4 relationship stats from a saved snapshot (used by debug Back/Rewind)
    public void restore(int[] snapshot) {
        if (snapshot == null || snapshot.length != values.length) {
            throw new IllegalArgumentException("Invalid stats snapshot.");
        }
        for (int i = 0; i < values.length; i++) {
            values[i] = clamp(snapshot[i]);
        }
    }

    public static String[] getLabels() {
        return Arrays.copyOf(LABELS, LABELS.length);
    }

    // Prints stats to console for testing
    public void displayStats() {
        for (int i = 0; i < values.length; i++) {
            System.out.println(LABELS[i] + ": " + values[i]);
        }
    }
}
