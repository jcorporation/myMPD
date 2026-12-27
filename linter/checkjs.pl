#!/usr/bin/perl -w
#
# SPDX-License-Identifier: GPL-3.0-or-later
# myMPD (c) 2018-2026 Juergen Mang <mail@juergenmang.de>
# https://github.com/jcorporation/mympd
#

use strict;
use File::Basename qw(basename);
use File::Find qw(find);

my $used_cmds;
my $functions;
my $methodes;
my @files = ();
my $file;

#get all cmds from html
my @htmlFiles = ("htdocs/index.html.in");
find({
    no_chdir => 1,
    wanted => sub {
        my $filename = $File::Find::name;
        push @htmlFiles, $filename if -f $filename and $filename =~ /\.html\.inc$/;
    }
}, "htdocs/parts");
for my $filename (@htmlFiles) {
    open $file, $filename or die "Can not open \"$filename\": $!";
    while (my $line = <$file>) {
        while ($line =~ s/data-href='\{"cmd":\s*"([^"]+)"//g) {
            $used_cmds->{$1} = $filename;
        }
    }
    close $file;
}

#get all javascript files
my $dirname = "htdocs/js/";
find({
    no_chdir => 1,
    wanted => sub {
        return if not -f $_ or $_ !~ /\.js$/;
        my $entry = basename($_);
        return if $entry eq "mympd-bootstrap.js";
        return if $entry eq "i18n.js";
        return if $entry eq "apidoc.js";
        push @files, $File::Find::name;
    }
}, $dirname);
@files = sort @files;

#get all cmds from javascript
for my $filename (@files) {
    open $file, $filename or die "Can't open file \"$filename\": $!";
    while (my $line = <$file>) {
        while ($line =~ s/"cmd": "([^"]+)"//g) {
            $used_cmds->{$1} = $filename;
        }
        if ($line =~ /function ([^)]+)\(/) {
            $functions->{$1} = 1;
        }
    }
    close($file);
}

open $file, "src/lib/api/api.h" or die "Can't open file \"src/lib/api/api.h\": $!";
while (my $line = <$file>) {
    if ($line =~ /^\s+X\(([^)]+)\)/) {
        $methodes->{$1} = 1;
    }
}
close $file;

#check if all used cmds are defined
my $rc = 0;
for my $cmd (keys %$used_cmds) {
    if ($cmd =~ /^MYMPD_API/) {
        if (not defined($methodes->{$cmd})) {
            print "Method $cmd not defined: $used_cmds->{$cmd}\n";
        }
    }
    elsif (not defined($functions->{$cmd})) {
        print "Function $cmd not defined: $used_cmds->{$cmd}\n";
        $rc=1;
    }
}

exit $rc;
