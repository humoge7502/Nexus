package com.nexus.growth

import androidx.compose.ui.res.stringResource
import com.nexus.growth.R
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.nexus.designsystem.component.NexusButton
import com.nexus.designsystem.component.NexusCard
import com.nexus.designsystem.component.SignalTag
import com.nexus.designsystem.component.SignalTone
import com.nexus.designsystem.theme.NexusGradients
import com.nexus.designsystem.theme.NexusShapes
import com.nexus.designsystem.theme.NexusSpacing
import com.nexus.designsystem.theme.NexusTypography
import com.nexus.designsystem.theme.nexus

@Composable
internal fun ActionCard(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    NexusCard(
        onClick = onClick,
        modifier = modifier,
        shape = NexusShapes.md,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.primary,
            modifier = Modifier.size(22.dp),
        )
        Spacer(Modifier.height(NexusSpacing.sm))
        Text(
            title,
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.SemiBold,
            color = MaterialTheme.colorScheme.onSurface,
        )
        Text(
            subtitle,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
internal fun TodaysChallenge(
    challenge: com.nexus.domain.model.DSAProblem?,
    onStart: () -> Unit,
) {
    if (challenge == null) return

    val difficultyLabel = when (challenge.difficulty) {
        com.nexus.domain.model.DsaDifficulty.EASY -> "Easy"
        com.nexus.domain.model.DsaDifficulty.MEDIUM -> "Medium"
        com.nexus.domain.model.DsaDifficulty.HARD -> "Hard"
    }
    val difficultyTone = when (challenge.difficulty) {
        com.nexus.domain.model.DsaDifficulty.EASY -> SignalTone.Signal
        com.nexus.domain.model.DsaDifficulty.MEDIUM -> SignalTone.Attention
        com.nexus.domain.model.DsaDifficulty.HARD -> SignalTone.Critical
    }

    NexusCard(shape = NexusShapes.lg) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Text(stringResource(R.string.growth_today_s_challenge),
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
            )

            Spacer(Modifier.height(NexusSpacing.sm))

            Row(verticalAlignment = Alignment.CenterVertically) {
                SignalTag(text = difficultyLabel, tone = difficultyTone)
                Spacer(Modifier.width(NexusSpacing.sm))
                Text(
                    challenge.title,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                    modifier = Modifier.weight(1f),
                )
                Text(
                    challenge.platform,
                    style = NexusTypography.DataLabel,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            Spacer(Modifier.height(NexusSpacing.md))

            NexusButton(
                text = stringResource(R.string.growth_start_challenge),
                onClick = onStart,
                modifier = Modifier.fillMaxWidth(),
                gradient = NexusGradients.PrimaryDeep,
            )
        }
    }
}
