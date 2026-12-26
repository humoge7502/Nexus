package com.nexus.common

import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

fun Long.toLocalDate(): LocalDate =
    // LocalDate.ofInstant needs API 34; LocalDateTime.ofInstant is API 26
    // (this project's minSdk) and yields the same local date for the
    // same instant + zone. The old call would crash on API 26-33.
    LocalDateTime.ofInstant(Instant.ofEpochMilli(this), ZoneId.systemDefault()).toLocalDate()

fun Long.toFormattedDate(pattern: String = "MMM dd, yyyy"): String {
    val formatter = DateTimeFormatter.ofPattern(pattern, Locale.getDefault())
    return toLocalDate().format(formatter)
}

fun LocalDate.toEpochMillis(): Long = this.atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli()

fun String?.orEmpty(): String = this ?: ""

fun Int.formatWithSuffix(): String = when {
    this >= 1_000_000 -> "${this / 1_000_000}M"
    this >= 1_000 -> "${this / 1_000}K"
    else -> toString()
}

fun Float.percentage(): String = "${(this * 100).toInt()}%"
