package com.nexus.designsystem.component.conversation

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowRight
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nexus.designsystem.component.innerLight
import com.nexus.designsystem.component.pressScale
import com.nexus.designsystem.theme.LocalReducedMotion
import com.nexus.designsystem.theme.NexusAnimation
import com.nexus.designsystem.theme.NexusShapes
import com.nexus.designsystem.theme.NexusSpacing
import com.nexus.designsystem.theme.NexusTypography
import com.nexus.designsystem.theme.nexus

/**
 * A code answer on a plate.
 *
 * The language is the plate label, so a block never arrives as an anonymous
 * rectangle, and the copy affordance is a real button because nobody should
 * retype a function out of a chat window.
 */
@Composable
fun CodeResponseCard(
    body: String,
    modifier: Modifier = Modifier,
    language: String = "",
    onCopy: (() -> Unit)? = null,
) {
    val ext = MaterialTheme.nexus
    val shape = NexusShapes.md

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(MaterialTheme.colorScheme.surfaceContainerLow)
            .border(NexusSpacing.hairline, ext.hairline, shape)
            .innerLight(shape),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = NexusSpacing.md, vertical = NexusSpacing.xs),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                text = language.ifBlank { "CODE" }.uppercase(),
                style = NexusTypography.DataLabel,
                color = ext.signal,
            )
            if (onCopy != null) CopyAffordance(onCopy = onCopy)
        }
        HorizontalRule(color = ext.hairline)
        Text(
            text = body,
            style = NexusTypography.Telemetry.copy(
                fontFamily = NexusTypography.Mono,
                fontSize = 13.sp,
                lineHeight = 20.sp,
            ),
            color = MaterialTheme.colorScheme.onSurface,
            modifier = Modifier
                .fillMaxWidth()
                .padding(NexusSpacing.md),
        )
    }
}

/** A cited source: numbered, tappable, and honest about which site it came from. */
@Composable
fun SourceReferenceCard(
    source: SourceReference,
    modifier: Modifier = Modifier,
    onOpen: (String) -> Unit = {},
) {
    val ext = MaterialTheme.nexus
    val haptic = LocalHapticFeedback.current
    val shape = NexusShapes.sm

    Row(
        modifier = modifier
            .fillMaxWidth()
            .pressScale()
            .clip(shape)
            .background(MaterialTheme.colorScheme.surfaceContainerLow)
            .border(NexusSpacing.hairline, ext.hairline, shape)
            .clickable(role = Role.Button) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onOpen(source.url)
            }
            .padding(horizontal = NexusSpacing.md, vertical = NexusSpacing.sm),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = source.index.toString(),
            style = NexusTypography.Telemetry,
            color = ext.structure,
            modifier = Modifier.width(NexusSpacing.lg),
        )
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = source.title,
                style = NexusTypography.TitleSmall,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            if (source.domain.isNotBlank()) {
                Text(
                    text = source.domain.removePrefix("www."),
                    style = NexusTypography.TelemetryMicro,
                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
        Icon(
            imageVector = Icons.AutoMirrored.Filled.ArrowRight,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.size(15.dp),
        )
    }
}

/** The step the mentor is proposing, with the control to take it attached. */
@Composable
fun ActionRecommendationCard(
    action: RecommendedAction,
    modifier: Modifier = Modifier,
) {
    val ext = MaterialTheme.nexus
    val haptic = LocalHapticFeedback.current
    val shape = NexusShapes.md

    Row(
        modifier = modifier
            .fillMaxWidth()
            .pressScale()
            .clip(shape)
            .background(MaterialTheme.colorScheme.surfaceContainerLow)
            .border(NexusSpacing.hairline, ext.signal.copy(alpha = 0.35f), shape)
            .innerLight(shape)
            .clickable(role = Role.Button) {
                haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                action.onAct()
            }
            .padding(NexusSpacing.md),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        // A signal tick rather than an icon: it is the same 2dp mark the
        // instrument surfaces use to mean "this one is live".
        Box(
            modifier = Modifier
                .size(width = 2.dp, height = 30.dp)
                .background(ext.signal),
        )
        Spacer(Modifier.width(NexusSpacing.md))
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = action.label,
                style = NexusTypography.TitleMedium,
                color = MaterialTheme.colorScheme.onSurface,
            )
            if (action.detail.isNotBlank()) {
                Spacer(Modifier.height(NexusSpacing.xxxs))
                Text(
                    text = action.detail,
                    style = NexusTypography.BodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        Spacer(Modifier.width(NexusSpacing.sm))
        Icon(
            imageVector = Icons.AutoMirrored.Filled.ArrowRight,
            contentDescription = null,
            tint = ext.signal,
            modifier = Modifier.size(18.dp),
        )
    }
}

/**
 * Reasoning the model exposed, collapsed by default.
 *
 * Collapsed rather than hidden, and labelled rather than decorative: a user
 * who wants to audit the advice can open it, and one who does not is not made
 * to scroll past it.
 */
@Composable
fun ReasoningSummary(
    text: String,
    modifier: Modifier = Modifier,
    label: String = "HOW THIS WAS REASONED",
) {
    val ext = MaterialTheme.nexus
    val haptic = LocalHapticFeedback.current
    var expanded by remember { mutableStateOf(false) }
    val reduced = LocalReducedMotion.current

    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(NexusShapes.xs)
                .clickable(role = Role.Button) {
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    expanded = !expanded
                }
                .padding(vertical = NexusSpacing.xs),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = label,
                style = NexusTypography.DataLabel,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.weight(1f),
            )
            Icon(
                imageVector = Icons.Filled.ExpandMore,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(16.dp),
            )
        }
        AnimatedVisibility(
            visible = expanded,
            enter = if (reduced) fadeIn() else fadeIn(tween(NexusAnimation.Duration.standard)) +
                expandVertically(tween(NexusAnimation.Duration.standard)),
            exit = if (reduced) fadeOut() else fadeOut(tween(NexusAnimation.Duration.fast)) +
                shrinkVertically(tween(NexusAnimation.Duration.fast)),
        ) {
            Text(
                text = richInline(text),
                style = NexusTypography.BodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier
                    .padding(top = NexusSpacing.xs)
                    .clip(NexusShapes.sm)
                    .background(MaterialTheme.colorScheme.surfaceContainerLow)
                    .padding(NexusSpacing.md),
            )
        }
    }
}

/** A emphasised instruction inside an answer — the "do this first" line. */
@Composable
fun ResponseCallout(
    label: String,
    text: String,
    modifier: Modifier = Modifier,
    tone: Color = MaterialTheme.nexus.signal,
) {
    val shape = NexusShapes.sm
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(tone.copy(alpha = 0.08f))
            .border(NexusSpacing.hairline, tone.copy(alpha = 0.3f), shape)
            .padding(NexusSpacing.md),
    ) {
        Text(
            text = label.uppercase(),
            style = NexusTypography.DataLabel,
            color = tone,
        )
        Spacer(Modifier.height(NexusSpacing.xs))
        Text(
            text = richInline(text),
            style = NexusTypography.BodyMedium,
            color = MaterialTheme.colorScheme.onSurface,
        )
    }
}

@Composable
private fun HorizontalRule(color: Color) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(NexusSpacing.hairline)
            .background(color),
    )
}

/** The quiet rail of openers under the composer. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PromptSuggestionRow(
    prompts: List<String>,
    modifier: Modifier = Modifier,
    label: String = "SUGGESTED",
    enabled: Boolean = true,
    onPrompt: (String) -> Unit,
) {
    val ext = MaterialTheme.nexus
    Column(modifier = modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                text = label.uppercase(),
                style = NexusTypography.DataLabel,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.width(NexusSpacing.xs))
            Box(
                modifier = Modifier
                    .weight(1f)
                    .height(NexusSpacing.hairline)
                    .background(ext.hairline),
            )
        }
        Spacer(Modifier.height(NexusSpacing.sm))
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(NexusSpacing.xs),
            verticalArrangement = Arrangement.spacedBy(NexusSpacing.xs),
        ) {
            prompts.forEach { prompt ->
                PromptSuggestion(
                    text = prompt,
                    enabled = enabled,
                    onClick = { onPrompt(prompt) },
                )
            }
        }
    }
}

@Composable
fun PromptSuggestion(
    text: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    onClick: () -> Unit,
) {
    val ext = MaterialTheme.nexus
    val haptic = LocalHapticFeedback.current
    val shape = NexusShapes.sm

    Row(
        modifier = modifier
            .pressScale()
            .clip(shape)
            .background(MaterialTheme.colorScheme.surfaceContainerLow)
            .border(
                NexusSpacing.hairline,
                if (enabled) ext.hairline else ext.hairline.copy(alpha = 0.4f),
                shape,
            )
            .clickable(enabled = enabled, role = Role.Button) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onClick()
            }
            .padding(horizontal = NexusSpacing.md, vertical = NexusSpacing.sm),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier
                .size(width = 2.dp, height = 13.dp)
                .background(if (enabled) ext.signal else ext.hairlineStrong),
        )
        Spacer(Modifier.width(NexusSpacing.sm))
        Text(
            text = text,
            style = NexusTypography.BodyMedium,
            color = if (enabled) {
                MaterialTheme.colorScheme.onSurface
            } else {
                MaterialTheme.colorScheme.onSurface.copy(alpha = 0.45f)
            },
        )
    }
}
