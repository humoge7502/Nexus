package com.nexus.explore

import androidx.compose.ui.res.stringResource
import com.nexus.explore.R
import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.nexus.designsystem.component.NexusCard
import com.nexus.designsystem.component.SignalTag
import com.nexus.designsystem.component.SignalTone
import com.nexus.designsystem.component.opportunity.DeadlineIndicator
import com.nexus.designsystem.component.pressScale
import com.nexus.designsystem.theme.NexusShapes
import com.nexus.designsystem.theme.NexusSpacing
import com.nexus.designsystem.theme.NexusTypography
import com.nexus.designsystem.theme.nexus
import com.nexus.domain.model.Certification
import com.nexus.domain.model.Hackathon
import com.nexus.domain.model.Price
import java.time.Instant
import java.time.LocalDate

@Composable
internal fun CategoryChip(
    category: ExploreCategory,
    isSelected: Boolean,
    onClick: () -> Unit,
) {
    val shape = NexusShapes.sm
    val bgColor by animateColorAsState(
        targetValue = if (isSelected) MaterialTheme.nexus.signalContainer
        else MaterialTheme.colorScheme.surfaceContainerLow.copy(alpha = 0.6f),
        label = "catBg",
    )
    val borderColor by animateColorAsState(
        targetValue = if (isSelected) MaterialTheme.nexus.signal.copy(alpha = 0.55f)
        else MaterialTheme.nexus.hairline,
        label = "catBorder",
    )
    val contentColor by animateColorAsState(
        targetValue = if (isSelected) MaterialTheme.nexus.onSignalContainer
        else MaterialTheme.colorScheme.onSurfaceVariant,
        label = "catContent",
    )

    Row(
        modifier = Modifier
            .pressScale()
            // A category is the primary way this page is filtered, and the chip
            // was 40dp tall - the shortest target on the screen. The minimum is
            // paid for here rather than in the padding so the whole box, not
            // just the glyph row, answers the press.
            .heightIn(min = 48.dp)
            .clip(shape)
            .background(bgColor)
            .border(NexusSpacing.hairline, borderColor, shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(
            imageVector = category.icon,
            contentDescription = null,
            tint = contentColor,
            modifier = Modifier.size(16.dp),
        )
        Spacer(Modifier.width(6.dp))
        Text(
            category.name,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = if (isSelected) FontWeight.SemiBold else FontWeight.Normal,
            color = contentColor,
        )
    }
}

@Composable
internal fun ExploreOpportunityCard(
    title: String,
    org: String,
    matchScore: Int?,
    missingSkills: List<String>,
    tags: List<String>,
    // Trust metadata: whether the pipeline's last check confirmed the link,
    // and how long the door stays open. Rendered as the same mono telemetry
    // the detail card uses — absent data stays absent; provenance renders on
    // the detail screen, where the link actually lives.
    verifiedAt: Instant? = null,
    deadline: LocalDate? = null,
    onClick: () -> Unit,
) {
    NexusCard(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 4.dp),
        shape = NexusShapes.md,
    ) {
        Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(42.dp).clip(NexusShapes.sm)
                    .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)),
                contentAlignment = Alignment.Center,
            ) {
                Text(org.take(2), style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.primary)
            }
            Spacer(Modifier.width(14.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold,
                    maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(org, style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(6.dp))
                val named = missingSkills.take(2).joinToString(", ")
                if (matchScore == null && named.isNotBlank()) {
                    // The listing stated a bar the student has not cleared yet. Saying
                    // "0%" is true and useless; naming the bar is what they can act on.
                    Text(
                        text = stringResource(R.string.explore_still_needs, named),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.nexus.attention,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                } else {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        for (tag in tags.take(2)) {
                            SignalTag(text = tag, tone = SignalTone.Neutral)
                        }
                    }
                }
                Spacer(Modifier.height(4.dp))
                // Trust line: the door's remaining time and whether the link
                // behind it was last confirmed — the two facts that decide
                // whether to act. A null deadline is rolling by the domain
                // contract; an unverified link shows no badge, not a promise.
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    DeadlineIndicator(deadline = deadline)
                    if (verifiedAt != null) {
                        Row(verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(NexusSpacing.xxs)) {
                            SignalTag(text = "VERIFIED", tone = SignalTone.Signal)
                            Text(
                                text = verifiedAt.toString().take(10),
                                style = NexusTypography.TelemetryMicro,
                                color = MaterialTheme.nexus.positive.copy(alpha = 0.8f),
                                maxLines = 1,
                            )
                        }
                    }
                }
            }
            Spacer(Modifier.width(8.dp))
            val percent = matchScore
            if (percent != null) {
                SignalTag(
                    text = stringResource(R.string.explore_match_percent, percent),
                    tone = if (percent >= 90) SignalTone.Signal else SignalTone.Neutral,
                )
            }
        }
    }
}

@Composable
internal fun CertificationCard(certification: Certification, onClick: () -> Unit) {
    NexusCard(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 4.dp),
        shape = NexusShapes.md,
    ) {
        Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(42.dp).clip(NexusShapes.sm)
                    .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Default.School,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(20.dp),
                )
            }
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    certification.title,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    certification.providerName.ifBlank { certification.provider.displayName },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.height(4.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    InfoPill(
                        text = String.format(java.util.Locale.US, "%.1f", certification.rating),
                        icon = Icons.Default.Star,
                    )
                    InfoPill("${certification.estimatedHours}h")
                    InfoPill(if (certification.price is Price.Free) "Free" else "Paid")
                }
            }
        }
    }
}

@Composable
internal fun InfoPill(text: String, icon: ImageVector? = null) {
    Row(
        modifier = Modifier
            .clip(NexusShapes.xs)
            .border(
                width = NexusSpacing.hairline,
                color = MaterialTheme.nexus.hairline,
                shape = NexusShapes.xs,
            )
            .padding(horizontal = 6.dp, vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.nexus.attention,
                modifier = Modifier.size(11.dp),
            )
            Spacer(Modifier.width(3.dp))
        }
        Text(
            text,
            style = NexusTypography.TelemetryMicro,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
internal fun HackathonCard(hackathon: Hackathon, onClick: () -> Unit) {
    NexusCard(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 4.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(42.dp).clip(NexusShapes.sm)
                    .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Default.EmojiEvents,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(20.dp),
                )
            }
            Spacer(Modifier.width(14.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(hackathon.title, style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.SemiBold, maxLines = 1)
                    if (hackathon.isLive) {
                        Spacer(Modifier.width(8.dp))
                        Box(
                            Modifier
                                .width(2.dp)
                                .height(11.dp)
                                .clip(NexusShapes.tag)
                                .background(MaterialTheme.nexus.attention),
                        )
                        Spacer(Modifier.width(5.dp))
                        Text(
                            stringResource(R.string.explore_live),
                            style = NexusTypography.DataLabel,
                            color = MaterialTheme.nexus.attention,
                        )
                    }
                }
                Text(hackathon.organizer, style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(2.dp))
                Text(stringResource(R.string.explore_prize, hackathon.prizePool),
                    style = NexusTypography.TelemetryMicro,
                    color = MaterialTheme.nexus.attention)
            }
        }
    }
}
