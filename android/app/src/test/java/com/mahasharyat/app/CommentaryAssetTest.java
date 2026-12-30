package com.mahasharyat.app;

import static org.junit.Assert.*;
import org.junit.Test;

public class CommentaryAssetTest {
    @Test public void everyRecordingNumberIsSupported() {
        for (int i=1; i<=16; i++) {
            String id = (i < 10 ? "0" : "") + i + "_voice_clip";
            assertEquals("public/audio/dialogues/" + id + ".wav", CommentaryAsset.path(id));
        }
    }

    @Test public void invalidRecordingNamesAreRejected() {
        for (String id : new String[] {null, "", "00_start", "17_end", "03_", "01_a/b", "04_x.wav", "02_../file"}) {
            assertNull(CommentaryAsset.path(id));
        }
    }
}
