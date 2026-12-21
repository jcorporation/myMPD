// SPDX-License-Identifier: BSD-3-Clause
// Copyright The Music Player Daemon Project

#ifndef LIBMPDCLIENT_FEATURE_H
#define LIBMPDCLIENT_FEATURE_H

/**
 * Protocol features which can be enabled or disabled with
 * mpd_send_enable_protocol_features() and
 * mpd_send_disable_protocol_features().
 *
 * @since libmpdclient 2.23, MPD 0.24
 */
enum mpd_protocol_feature
{
	/**
	 * Special value returned by mpd_feature_name_parse() when an
	 * unknown name was passed.
	 */
	MPD_FEATURE_UNKNOWN = -1,

	/** hide stored playlists in the "lsinfo" response of the root */
	MPD_FEATURE_HIDE_PLAYLISTS_IN_ROOT,

	/* IMPORTANT: the ordering above must be
	   retained, or else the libmpdclient ABI breaks */

	MPD_FEATURE_COUNT
};

#ifdef __cplusplus
extern "C" {
#endif

/**
 * Looks up the name of the specified protocol feature.
 *
 * @since libmpdclient 2.23
 *
 * @return the name, or NULL if the protocol feature is not valid
 */
const char *
mpd_feature_name(enum mpd_protocol_feature feature);

/**
 * Parses a protocol feature name, and returns its #mpd_protocol_feature value.
 *
 * @since libmpdclient 2.23
 *
 * @return a #mpd_protocol_feature value, or MPD_FEATURE_UNKNOWN if the name was
 * not recognized
 */
enum mpd_protocol_feature
mpd_feature_name_parse(const char *name);

#ifdef __cplusplus
}
#endif

#endif
