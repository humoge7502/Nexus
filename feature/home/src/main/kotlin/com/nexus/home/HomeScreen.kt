package com.nexus.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.WifiOff
import androidx.compose.material3.Icon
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
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.nexus.designsystem.component.InstrumentGauge
import com.nexus.domain.model.UserStats
import com.nexus.domain.model.VerificationPolicy
import com.nexus.domain.model.VerificationState
import kotlin.math.roundToInt
import com.nexus.designsystem.component.NexusIconButton
import com.nexus.designsystem.component.NexusWordmark
import com.nexus.designsystem.component.NexusPullToRefresh
import com.nexus.designsystem.component.CareerIntelligenceOrbit
import com.nexus.designsystem.component.OrbitDimension
import com.nexus.designsystem.component.SectionHeader
import com.nexus.designsystem.component.SignalField
import com.nexus.designsystem.component.feedback.EditorialStatusBand
import com.nexus.designsystem.component.feedback.StatusTone
import com.nexus.designsystem.component.intelligence.CareerActionCard
import com.nexus.designsystem.util.minimumTouchTarget
import com.nexus.designsystem.component.SweepReadout
import com.nexus.designsystem.component.TelemetryItem
import com.nexus.designsystem.component.TelemetryStrip
import com.nexus.designsystem.component.borderBeam
import com.nexus.designsystem.component.editorial.EditorialSurface
import com.nexus.designsystem.effect.RevealOnLoad
import com.nexus.designsystem.effect.RevealWords
import com.nexus.designsystem.effect.nexusItemPlacement
import com.nexus.designsystem.theme.NexusShapes
import com.nexus.designsystem.theme.NexusSpacing
import com.nexus.designsystem.theme.NexusTypography
import com.nexus.designsystem.theme.nexus
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Calendar
import java.util.Locale

@Composable
fun HomeScreen(
    viewModel: HomeViewModel = hiltViewModel(),
    onInternshipClick: (String) -> Unit = {},
    onCertificationClick: (String) -> Unit = {},
    onViewAllInternships: () -> Unit = {},
    onNavigateToProductivity: () -> Unit = {},
    onNavigateToProfile: () -> Unit = {},
    onNavigateToApplications: () -> Unit = {},
    onNavigateToNotifications: () -> Unit = {},
    onOpenCommandPalette: () -> Unit = {},
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()

    NexusPullToRefresh(
        isRefreshing = uiState.isOpportunitiesLoading,
        onRefresh = viewModel::retryOpportunities,
        modifier = Modifier.fillMaxSize(),
    ) {
        SignalField(modifier = Modifier.fillMaxSize())
        HomeFeed(
            uiState = uiState,
            onInternshipClick = onInternshipClick,
            onViewAllInternships = onViewAllInternships,
            onNavigateToApplications = onNavigateToApplications,
            onNavigateToProductivity = onNavigateToProductivity,
            onNavigateToNotifications = onNavigateToNotifications,
            onOpenCommandPalette = onOpenCommandPalette,
            onRetryOpportunities = viewModel::retryOpportunities,
        )
    }
}

@Composable
private fun HomeFeed(
    uiState: HomeUiState,
    onInternshipClick: (String) -> Unit,
    onViewAllInternships: () -> Unit,
    onNavigateToApplications: () -> Unit,
    onNavigateToProductivity: () -> Unit,
    onNavigateToNotifications: () -> Unit,
    onOpenCommandPalette: () -> Unit,
    onRetryOpportunities: () -> Unit,
) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(top = 16.dp),
        contentPadding = PaddingValues(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp)
    ) {
        item {
            NexusWordmark(
                label = stringResource(R.string.home_brand_label),
                modifier = Modifier.padding(horizontal = 24.dp),
            )
        }

        item {
            GreetingSection(
                userName = uiState.userName,
                streakDays = uiState.streakDays,
                careerNextStep = uiState.careerNextStep,
                onNavigateToNotifications = onNavigateToNotifications,
                onOpenCommandPalette = onOpenCommandPalette,
                modifier = Modifier.padding(horizontal = 24.dp)
            )
        }

        item {
            RevealOnLoad(delayMillis = 40) {
                CareerReadinessCard(
                    score = uiState.stats.careerReadinessScore,
                    caption = uiState.careerNextStep,
                    metric = uiState.careerNextStepMetric,
                    onViewDetails = onNavigateToProductivity,
                    modifier = Modifier.padding(horizontal = 24.dp)
                )
            }
        }

        item {
            RevealOnLoad(delayMillis = 110) {
                HomeTelemetry(
                    applications = uiState.stats.totalApplications,
                    certs = uiState.stats.completedCerts,
                    streak = uiState.stats.currentStreak,
                    interviews = uiState.stats.interviewsScheduled,
                )
            }
        }

        item {
            RevealOnLoad(delayMillis = 150) {
                CareerOrbitSection(
                    stats = uiState.stats,
                    modifier = Modifier.padding(horizontal = 24.dp),
                )
            }
        }

        if (uiState.weeklyActions.isNotEmpty()) {
            item {
                SectionHeader(
                    title = stringResource(R.string.home_movable_this_week),
                    index = "01",
                    modifier = Modifier.padding(horizontal = 24.dp)
                )
            }
            item {
                RevealOnLoad(delayMillis = 130) {
                    Column(
                        verticalArrangement = Arrangement.spacedBy(NexusSpacing.sm),
                        modifier = Modifier.padding(horizontal = 24.dp),
                    ) {
                        for (action in uiState.weeklyActions) {
                            CareerActionCard(
                                title = action.title,
                                detail = action.description,
                                actionLabel = stringResource(R.string.home_open_plan),
                                onAct = onNavigateToProductivity,
                                isUrgent = action.impact == "HIGH",
                                cost = action.metric.takeIf { it.isNotBlank() },
                            )
                        }
                    }
                }
            }
        }

        item {
            SectionHeader(
                title = stringResource(R.string.home_today_s_opportunities),
                index = "02",
                actionText = stringResource(R.string.home_view_all),
                onAction = onViewAllInternships,
                modifier = Modifier.padding(horizontal = 24.dp)
            )
        }

        item {
            RevealOnLoad(delayMillis = 180) {
                val freshest = uiState.todayOpportunities
                    .mapNotNull { it.verifiedAt }
                    .maxOrNull()
                val verification = VerificationPolicy.stateOf(freshest, java.time.Instant.now())
                // The band only speaks when the day's listings carry an aging
                // source check — fresh verified links render no furniture.
                // Stale and expired mirror the Explore catalog band: one
                // vocabulary, spoken the same way on every surface.
                when (verification) {
                    VerificationState.STALE -> SourceCheckBand(
                        detail = "Links last confirmed ${freshest?.toString()?.take(10)}.",
                        tone = StatusTone.Neutral,
                    )
                    VerificationState.EXPIRED -> SourceCheckBand(
                        detail = "Links last confirmed ${freshest?.toString()?.take(10)}. Deadlines may have moved.",
                        tone = StatusTone.Fault,
                    )
                    else -> {}
                }
                when {
                    uiState.todayOpportunities.isNotEmpty() -> LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(16.dp),
                    contentPadding = PaddingValues(horizontal = 24.dp)
                ) {
                    items(uiState.todayOpportunities) { internship ->
                        OpportunityCard(
                            internship = internship,
                            onClick = { onInternshipClick(internship.id) }
                        )
                    }
                }

                uiState.isOpportunitiesLoading -> OpportunitySkeletonRow()

                uiState.opportunitiesError != null -> OpportunityInlineState(
                    icon = Icons.Default.WifiOff,
                    title = stringResource(R.string.home_opportunities_offline),
                    message = uiState.opportunitiesError.orEmpty(),
                    actionLabel = stringResource(R.string.home_try_again),
                    onAction = onRetryOpportunities,
                    modifier = Modifier.padding(horizontal = 24.dp)
                )

                else -> OpportunityInlineState(
                    icon = Icons.Default.Search,
                    title = stringResource(R.string.home_no_opportunities_yet),
                    message = stringResource(R.string.home_no_opportunities_message),
                    actionLabel = stringResource(R.string.home_browse_all),
                    onAction = onViewAllInternships,
                    modifier = Modifier.padding(horizontal = 24.dp)
                )
                }
            }
        }

        if (uiState.activeApplications.isNotEmpty()) {
            item {
                SectionHeader(
                    title = stringResource(R.string.home_your_applications),
                    index = "03",
                    actionText = stringResource(R.string.home_track),
                    onAction = onNavigateToApplications,
                    modifier = Modifier.padding(horizontal = 24.dp)
                )
            }

            items(uiState.activeApplications, key = { "application_${it.id}" }) { application ->
                ApplicationSummaryCard(
                    application = application,
                    modifier = nexusItemPlacement().padding(horizontal = 24.dp),
                )
            }
        }

        uiState.dailyQuote?.let { quote ->
            item {
                MotivationalQuoteCard(
                    quote = quote,
                    modifier = Modifier.padding(horizontal = 24.dp)
                )
            }
        }
    }
}

@Composable
private fun HomeTelemetry(
    applications: Int,
    certs: Int,
    streak: Int,
    interviews: Int,
) {
    RevealOnLoad(delayMillis = 110) {
        TelemetryStrip(
            items = listOf(
                TelemetryItem(
                    label = stringResource(R.string.home_applications),
                    value = applications,
                ),
                TelemetryItem(
                    label = stringResource(R.string.home_certs),
                    value = certs,
                ),
                TelemetryItem(
                    label = stringResource(R.string.home_day_streak),
                    value = streak,
                    accent = MaterialTheme.nexus.attention,
                ),
                TelemetryItem(
                    label = stringResource(R.string.home_interviews),
                    value = interviews,
                ),
            ),
            modifier = Modifier.padding(horizontal = 24.dp)
        )
    }
}

@Composable
private fun GreetingSection(
    userName: String,
    streakDays: Int,
    careerNextStep: String,
    onNavigateToNotifications: () -> Unit,
    onOpenCommandPalette: () -> Unit = {},
    modifier: Modifier = Modifier,
) {
    val currentHour = remember { Calendar.getInstance().get(Calendar.HOUR_OF_DAY) }
    val greetingRes = when (currentHour) {
        in 5..11 -> R.string.home_greeting_morning
        in 12..16 -> R.string.home_greeting_afternoon
        in 17..20 -> R.string.home_greeting_evening
        else -> R.string.home_greeting_night
    }
    val greeting = stringResource(greetingRes)
    val dateLabel = remember {
        LocalDate.now().format(DateTimeFormatter.ofPattern("dd MMM", Locale.getDefault()))
    }

    Column(modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            RevealWords(
                text = greeting,
                // The greeting is the screen's one narrative sentence — the serif
                // byline above the instrument's loudest readout, not a caption
                // competing with the telemetry for the same tiny size.
                style = NexusTypography.EditorialTitle,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.weight(1f),
            )
            Text(
                text = dateLabel,
                style = NexusTypography.TelemetryMicro,
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.8f),
            )
            NexusIconButton(
                icon = Icons.Default.Search,
                contentDescription = stringResource(R.string.home_cd_search),
                onClick = onOpenCommandPalette,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            NexusIconButton(
                icon = Icons.Default.Notifications,
                contentDescription = stringResource(R.string.home_cd_notifications),
                onClick = onNavigateToNotifications,
                modifier = Modifier.padding(start = 4.dp),
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = userName,
            style = MaterialTheme.typography.headlineLarge,
            fontWeight = FontWeight.SemiBold,
            color = MaterialTheme.colorScheme.onBackground
        )
        if (careerNextStep.isNotBlank()) {
            Spacer(modifier = Modifier.height(4.dp))
            // The moodboard's milestone aside, in the product's own voice: the
            // serif italic under the byline. Encouragement, never a metric —
            // the number itself lives one plate down.
            Text(
                text = stringResource(R.string.home_milestone_voice),
                style = NexusTypography.Voice,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        if (streakDays > 0) {
            Spacer(modifier = Modifier.height(8.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Default.LocalFireDepartment,
                    contentDescription = null,
                    tint = MaterialTheme.nexus.attention,
                    modifier = Modifier.size(14.dp)
                )
                Spacer(modifier = Modifier.width(5.dp))
                Text(
                    text = pluralStringResource(R.plurals.home_streak_days, streakDays, streakDays),
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

/**
 * The orbit renders the same five readings the telemetry strip states, as
 * fractions of stated campaign milestones — five applications tracked, five
 * certifications earned, a seven-day consistency week, three interviews
 * booked — so a half-full satellite is a milestone half-met, never a score
 * the readiness model never produced.
 */
@Composable
private fun CareerOrbitSection(stats: UserStats, modifier: Modifier = Modifier) {
    val dimensions = listOf(
        OrbitDimension(
            id = "readiness",
            label = stringResource(R.string.home_orbit_readiness),
            fraction = stats.careerReadinessScore.coerceIn(0f, 1f),
            reading = "${(stats.careerReadinessScore * 100).roundToInt()}%",
        ),
        OrbitDimension(
            id = "applications",
            label = stringResource(R.string.home_applications),
            fraction = (stats.totalApplications / 5f).coerceIn(0f, 1f),
            reading = stringResource(R.string.home_orbit_reading_tracked, stats.totalApplications),
        ),
        OrbitDimension(
            id = "certs",
            label = stringResource(R.string.home_certs),
            fraction = (stats.completedCerts / 5f).coerceIn(0f, 1f),
            reading = stringResource(R.string.home_orbit_reading_earned, stats.completedCerts),
        ),
        OrbitDimension(
            id = "streak",
            label = stringResource(R.string.home_day_streak),
            fraction = (stats.currentStreak / 7f).coerceIn(0f, 1f),
            reading = stringResource(R.string.home_orbit_reading_streak, stats.currentStreak),
        ),
        OrbitDimension(
            id = "interviews",
            label = stringResource(R.string.home_interviews),
            fraction = (stats.interviewsScheduled / 3f).coerceIn(0f, 1f),
            reading = stringResource(R.string.home_orbit_reading_scheduled, stats.interviewsScheduled),
        ),
    )
    CareerIntelligenceOrbit(
        dimensions = dimensions,
        centerValue = "${(stats.careerReadinessScore * 100).roundToInt()}",
        centerLabel = stringResource(R.string.home_orbit_readiness),
        hint = stringResource(R.string.home_orbit_hint),
        contentDescription = dimensions.joinToString(separator = ", ") { "${it.label}: ${it.reading}" },
        modifier = modifier,
    )
}
