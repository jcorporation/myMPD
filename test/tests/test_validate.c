/*
 SPDX-License-Identifier: GPL-3.0-or-later
 myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
 https://github.com/jcorporation/mympd
*/

#include "compile_time.h"
#include "utility.h"

#include "dist/utest/utest.h"
#include "src/lib/sds/sds_extras.h"
#include "src/lib/validate.h"

UTEST(validate, test_validate_json) {
    //valid
    sds data = sdsnew("{\"key1\":\"value1\"}");
    ASSERT_TRUE(validate_json_object(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdjlk");
    ASSERT_FALSE(validate_json_object(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_array) {
    //valid
    sds data = sdsnew("[\"key1\":\"value1\"]");
    ASSERT_TRUE(validate_json_array(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdjlk");
    ASSERT_FALSE(validate_json_array(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_isbase64) {
    sds data = sdsnew("TWFu");
    ASSERT_TRUE(vcb_isbase64(data));
    sdsclear(data);
    data = sdscat(data, "TWE=");
    ASSERT_TRUE(vcb_isbase64(data));
    sdsclear(data);
    data = sdscat(data, "TQ==");
    ASSERT_TRUE(vcb_isbase64(data));

    sdsclear(data);
    ASSERT_FALSE(vcb_isbase64(data));
    data = sdscat(data, "TWF");
    ASSERT_FALSE(vcb_isbase64(data));
    sdsclear(data);
    data = sdscat(data, "T=Fu");
    ASSERT_FALSE(vcb_isbase64(data));
    sdsclear(data);
    data = sdscat(data, "TW$u");
    ASSERT_FALSE(vcb_isbase64(data));
    sdsclear(data);
    data = sdscat(data, "TQ===");
    ASSERT_FALSE(vcb_isbase64(data));
    sdsclear(data);
    data = sdscat(data, "TWFu\nTWFu");
    ASSERT_TRUE(vcb_isbase64(data));
    sdsclear(data);
    data = sdscat(data, "TQ==\nA");
    ASSERT_FALSE(vcb_isbase64(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_isalnum) {
    //valid
    sds data = sdsnew("asdfdsf12312_");
    ASSERT_TRUE(vcb_isalnum(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdjl/k");
    ASSERT_FALSE(vcb_isalnum(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_isdigit) {
    //valid
    sds data = sdsnew("012312");
    ASSERT_TRUE(vcb_isdigit(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdjl/k");
    ASSERT_FALSE(vcb_isdigit(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_isprint) {
    //valid
    sds data = sdsnew("012312");
    ASSERT_TRUE(vcb_isprint(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdjl/köä");
    ASSERT_FALSE(vcb_isprint(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_ishexcolor) {
    //valid
    sds data = sdsnew("#ffbbcc");
    ASSERT_TRUE(vcb_ishexcolor(data));
    sdsclear(data);
    data = sdscat(data, "#abc");
    ASSERT_TRUE(vcb_ishexcolor(data));

    //invalid
    sdsclear(data);
    data = sdscat(data, "#");
    ASSERT_FALSE(vcb_ishexcolor(data));
    sdsclear(data);
    data = sdscat(data, "#1");
    ASSERT_FALSE(vcb_ishexcolor(data));
    sdsclear(data);
    data = sdscat(data, "#12345");
    ASSERT_FALSE(vcb_ishexcolor(data));
    sdsclear(data);
    data = sdscat(data, "asdfsfdjl/köä");
    ASSERT_FALSE(vcb_ishexcolor(data));
    sdsclear(data);
    data = sdscat(data, "ffbb#aa");
    ASSERT_FALSE(vcb_ishexcolor(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_isname) {
    //valid
    sds data = sdsnew("01231wer23-äö?2");
    ASSERT_TRUE(vcb_isname(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdjl\n");
    ASSERT_FALSE(vcb_isname(data));
    sdsclear(data);
    data = sdscat(data, "sdaf\\u4589");
    ASSERT_FALSE(vcb_isname(data));
    sdsclear(data);
    data = sdscat(data, "sdaf\a4589");
    ASSERT_FALSE(vcb_isname(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_istext) {
    //valid
    sds data = sdsnew("01231wer23-äö\n?2");
    ASSERT_TRUE(vcb_istext(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdjl\a");
    ASSERT_FALSE(vcb_istext(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_isfilename) {
    //valid
    sds data = sdsnew("01231wer23-äö2");
    ASSERT_TRUE(vcb_isfilename(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfd\ajl");
    ASSERT_FALSE(vcb_isfilename(data));
    sdsclear(data);
    data = sdscat(data, "asdfsfd/jl");
    ASSERT_FALSE(vcb_isfilename(data));
    sdsclear(data);
    data = sdscat(data, ".");
    ASSERT_FALSE(vcb_isfilename(data));
    sdsclear(data);
    data = sdscat(data, "..");
    ASSERT_FALSE(vcb_isfilename(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_isfilepath) {
    //valid
    sds data = sdsnew("01231wer23-äö2");
    ASSERT_TRUE(vcb_isfilepath(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfs\bfdjl");
    ASSERT_FALSE(vcb_isfilepath(data));
    sdsclear(data);
    data = sdscat(data, "asdfsfd\\u5676jl");
    ASSERT_FALSE(vcb_isfilepath(data));
    sdsclear(data);
    data = sdscatlen(data, "asdfsfd\0jl", 10);
    ASSERT_FALSE(vcb_isfilepath(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_ispathfilename) {
    //valid
    sds data = sdsnew("01231wer23-äö2");
    ASSERT_TRUE(vcb_ispathfilename(data));
    sdsclear(data);
    data = sdscat(data, "/dir/dir2/file");
    ASSERT_TRUE(vcb_ispathfilename(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "/dir/dir2/file/");
    ASSERT_FALSE(vcb_ispathfilename(data));
    sdsclear(data);
    data = sdscat(data, "https://example.com/track.mp3");
    ASSERT_FALSE(vcb_ispathfilename(data));
    sdsclear(data);
    data = sdscat(data, "../../../../../../etc/hosts");
    ASSERT_FALSE(vcb_ispathfilename(data));
    sdsclear(data);
    data = sdscat(data, "asdfs\bfdjl");
    ASSERT_FALSE(vcb_ispathfilename(data));
    sdsclear(data);
    data = sdscat(data, "asdfsfd\\u5676jl");
    ASSERT_FALSE(vcb_ispathfilename(data));
    sdsclear(data);
    data = sdscatlen(data, "asdfsfd\0jl", 10);
    ASSERT_FALSE(vcb_ispathfilename(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_isuri) {
    //valid
    sds data = sdsnew("https://jcgames.de");
    ASSERT_TRUE(vcb_isuri(data));
    sdsclear(data);
    data = sdscat(data, "/asdfsfdjl/sdf");
    ASSERT_TRUE(vcb_isuri(data));
    sdsclear(data);
    data = sdscat(data, "../../../../../../etc/hosts");
    ASSERT_FALSE(vcb_isuri(data));
    sdsclear(data);
    data = sdscat(data, "../../../../../../etc/hosts://example");
    ASSERT_FALSE(vcb_isuri(data));
    sdsclear(data);
    data = sdscat(data, "https://example.com/\npath");
    ASSERT_FALSE(vcb_isuri(data));
    sdsclear(data);
    data = sdscat(data, "https://");
    ASSERT_FALSE(vcb_isuri(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_isstreamuri) {
    sds data = sdsnew("https://jcgames.de");
    ASSERT_TRUE(vcb_isstreamuri(data));
    sdsclear(data);
    data = sdscat(data, "../../../../../../etc/hosts://example");
    ASSERT_FALSE(vcb_isstreamuri(data));
    sdsclear(data);
    data = sdscat(data, "https://example.com/\npath");
    ASSERT_FALSE(vcb_isstreamuri(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_iscolumn) {
    //valid
    sds data = sdsnew("Artist");
    ASSERT_TRUE(vcb_isfield(data));
    sdsclear(data);
    data = sdscat(data, "Duration");
    ASSERT_TRUE(vcb_isfield(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdj");
    ASSERT_FALSE(vcb_isfield(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_istaglist) {
    //valid
    sds data = sdsnew("Artist, Title");
    ASSERT_TRUE(vcb_istaglist(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "Artist, asdfsfdj");
    ASSERT_FALSE(vcb_istaglist(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_ismpdtag) {
    //valid
    sds data = sdsnew("Artist");
    ASSERT_TRUE(vcb_ismpdtag(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdj");
    ASSERT_FALSE(vcb_ismpdtag(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_ismpdtag_or_any) {
    //valid
    sds data = sdsnew("Artist");
    ASSERT_TRUE(vcb_ismpdtag_or_any(data));
    sdsclear(data);
    data = sdscat(data, "any");
    ASSERT_TRUE(vcb_ismpdtag_or_any(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdj");
    ASSERT_FALSE(vcb_ismpdtag_or_any(data));
    FREE_SDS(data);
}

UTEST(validate, test_validate_ismpdsort) {
    //valid
    sds data = sdsnew("Artist");
    ASSERT_TRUE(vcb_ismpdsort(data));
    sdsclear(data);
    data = sdscat(data, "shuffle");
    ASSERT_TRUE(vcb_ismpdsort(data));
    sdsclear(data);
    //invalid
    data = sdscat(data, "asdfsfdj");
    ASSERT_FALSE(vcb_ismpdsort(data));
    FREE_SDS(data);
}

UTEST(validate, test_check_dir_traversal) {
    //valid
    ASSERT_TRUE(check_dir_traversal("dir/dir2/file"));
    ASSERT_TRUE(check_dir_traversal("/dir/dir2/file.txt"));
    ASSERT_TRUE(check_dir_traversal("dir/dir2/file.txt.gz"));
    //invalid
    ASSERT_FALSE(check_dir_traversal("../dir/dir2/file"));
    ASSERT_FALSE(check_dir_traversal("dir/../file"));
    ASSERT_FALSE(check_dir_traversal("dir/./file"));
    ASSERT_FALSE(check_dir_traversal("dir//file"));
    ASSERT_FALSE(check_dir_traversal("/dir/file/.."));
}

UTEST(validate, test_path_in_folder) {
    //valid
    ASSERT_TRUE(path_in_folder("/dir/dir2", "/dir/dir2/file.txt"));
    ASSERT_TRUE(path_in_folder("/dir/dir2", "/dir/dir2/subdir/file.txt"));
    //invalid
    ASSERT_FALSE(path_in_folder("/dir/dir2", "/dir/dir3/file.txt"));
    ASSERT_FALSE(path_in_folder("/dir/dir2", "/dir/dir2/../file.txt"));
    ASSERT_FALSE(path_in_folder("/dir/dir2", "/dir/dir2/subdir/../../file.txt"));
    ASSERT_FALSE(path_in_folder("/dir/dir2", "/otherdir/file.txt"));
}

#ifdef MYMPD_ENABLE_UTF8
UTEST(validate, test_validators_reject_invalid_utf8) {
    const char invalid_bytes[] = { (char)0xf0, '(', (char)0x8c, '(' };
    sds invalid = sdsnewlen(invalid_bytes, sizeof(invalid_bytes));
    ASSERT_FALSE(vcb_istext(invalid));
    ASSERT_FALSE(vcb_isname(invalid));
    ASSERT_FALSE(vcb_isfilename_silent(invalid));
    ASSERT_FALSE(vcb_isfilepath(invalid));

    sds uri = sdscatlen(sdsempty(), "https://example/", sizeof("https://example/") - 1);
    uri = sdscatsds(uri, invalid);
    ASSERT_FALSE(vcb_isuri(uri));
    ASSERT_FALSE(vcb_isstreamuri(uri));
    FREE_SDS(uri);

    sds json = sdscatlen(sdsempty(), "{\"input\":\"", sizeof("{\"input\":\"") - 1);
    json = sdscatsds(json, invalid);
    json = sdscat(json, "\"}");
    ASSERT_FALSE(validate_json_object(json));
    FREE_SDS(json);
    FREE_SDS(invalid);
}
#endif
