package com.nexus.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nexus.designsystem.component.InstrumentGauge
import kotlin.math.roundToInt
import com.nexus.designsystem.component.feedback.EditorialStatusBand
import com.nexus.designsystem.component.feedback.StatusTone
import com.nexus.designsystem.util.minimumTouchTarget
import com.nexus.designsystem.component.SweepReadout
import com.nexus.designsystem.component.borderBeam
import com.nexus.designsystem.component.editorial.EditorialSurface
import com.nexus.designsystem.theme.NexusShapes
import com.nexus.designsystem.theme.NexusSpacing
import com.nexus.designsystem.theme.NexusTypography
import com.nexus.designsystem.theme.nexus
import java.util.Locale

@Composable
internal fun CareerReadinessCard(
    score: Float,
    caption: String,
    metric: String,
    onViewDetails: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    val ext = MaterialTheme.nexus
    // Single-clock hero: SweepReadout's sweepValue drives both the digits
    // and the gauge arc (via onArc), so the number can never disagree
    // with the dial mid-sweep. Gauge runs with animateProgress=false so
    // it does not re-animate the already-animated value.
    var arcFraction by remember { mutableFloatStateOf(0f) }
    val readinessCaption = stringResource(R.string.home_readiness_caption)
    val readinessLabel = stringResource(R.string.text_career_readiness)

    // Readiness sits on paper, not on a field of its own colour. A saturated
    // plate makes the loudest object on the screen the *background* of a
    // measurement, and a gauge drawn in ink on ink — which is what this was —
    // cannot be read at all. On paper the dial is the only lit thing, so it is
    // the only thing the eye measures.
    // borderBeam: the hairline, lit — the one signature plate per screen.
    EditorialSurface(modifier = modifier.fillMaxWidth().borderBeam(shape = NexusShapes.lg)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = stringResource(R.string.text_career_readiness).uppercase(Locale.ROOT),
                    style = NexusTypography.DataLabel,
                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                )
                Spacer(modifier = Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.Bottom) {
                    SweepReadout(
                        score = (score * 100f).coerceIn(0f, 100f),
                        decimals = 0,
                        style = NexusTypography.TelemetryDisplay.copy(
                            fontSize = 54.sp,
                            lineHeight = 56.sp,
                        ),
                        color = MaterialTheme.colorScheme.onSurface,
                        onArc = { arcFraction = (it / 100f).coerceIn(0f, 1f) },
                    )
                    Text(
                        text = "%",
                        style = NexusTypography.TelemetryLarge,
                        color = ext.signal.copy(alpha = 0.6f),
                        modifier = Modifier.padding(start = 4.dp, bottom = 7.dp),
                    )
                }
            }
            Spacer(modifier = Modifier.width(12.dp))
            // Left on the gauge's own defaults: signal arc, ink track. That is the
            // one combination that measures cleanly on this surface. Driven by
            // the same sweepValue as the digits (animateProgress=false).
            InstrumentGauge(
                progress = arcFraction,
                modifier = Modifier.size(112.dp),
                animateProgress = false,
                // The dial is this plate's semantic anchor. Without a
                // description TalkBack skips it entirely and the readiness
                // reading is never announced.
                contentDescription = "$readinessLabel ${(score * 100f).roundToInt()} of 100",
            )
        }

        Spacer(modifier = Modifier.height(18.dp))
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(NexusSpacing.hairline)
                .background(ext.hairline),
        )
        Spacer(modifier = Modifier.height(13.dp))
        Row(verticalAlignment = Alignment.Top) {
            Box(
                modifier = Modifier
                    .padding(top = 4.dp, end = 10.dp)
                    .size(width = 2.dp, height = 11.dp)
                    .background(ext.signal),
            )
            // The figure and the sentence travel in separate registers: the
            // metric reads first in mono, the caption speaks beneath it. One
            // merged sentence made the number something to skim past.
            Column {
                if (metric.isNotBlank()) {
                    Text(
                        text = metric.uppercase(Locale.ROOT),
                        style = NexusTypography.Telemetry,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                }
                Text(
                    text = caption.ifBlank { readinessCaption },
                    style = NexusTypography.EditorialBody,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        if (onViewDetails != null) {
            Spacer(modifier = Modifier.height(10.dp))
            // The moodboard's View Details affordance: the tertiary voice
            // (m3 TextButton) carrying the reader to the full readiness
            // ledger, where the score decomposes into its inputs.
            TextButton(
                onClick = onViewDetails,
                modifier = Modifier.minimumTouchTarget(),
            ) {
                Text(
                    text = stringResource(R.string.home_view_details).uppercase(Locale.ROOT),
                    style = NexusTypography.DataLabel,
                    color = ext.signal,
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "→",
                    style = NexusTypography.DataLabel,
                    color = ext.signal,
                )
            }
        }
    }
}

/** The day's source-check band: one vocabulary with the Explore catalog band. */
@Composable
internal fun SourceCheckBand(detail: String, tone: StatusTone) {
    EditorialStatusBand(
        label = "SOURCE CHECK",
        detail = detail,
        tone = tone,
        modifier = Modifier.padding(horizontal = 24.dp, vertical = 4.dp),
    )
}
