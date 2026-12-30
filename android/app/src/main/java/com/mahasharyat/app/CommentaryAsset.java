package com.mahasharyat.app;

import java.util.regex.Pattern;

final class CommentaryAsset {
    private static final Pattern ID = Pattern.compile("(0[1-9]|1[0-6])_[a-z_]{1,48}");

    static String path(String id) {
        return id != null && ID.matcher(id).matches() ? "public/audio/dialogues/" + id + ".wav" : null;
    }
}
